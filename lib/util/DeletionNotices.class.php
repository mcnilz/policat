<?php

final class DeletionNotices {
  public const ESCALATED = 3;
  public const REDACTED = 4;
  public const DEADLINES = [
    1 => 'first_reminder_days',
    2 => 'second_reminder_days',
    self::ESCALATED => 'escalation_days',
    self::REDACTED => 'redaction_days',
  ];
  private const PREFIX = 'deletion.window.';
  private const SUMMARY = 'Deletion request summary';
  private const REMINDER = 'Deletion request reminder';
  private const ESCALATION = 'Unresolved deletion request';

  public static function created(Ticket $ticket) {
    $time = strtotime($ticket->getCreatedAt() . ' UTC');
    self::ownerWindow($ticket->getToId(), $time, $ticket);
  }

  // The window survives early closure of its first ticket. Use the owner row
  // to serialize simultaneous first deletions, including when no window exists.
  private static function ownerWindow($ownerId, $now, $ticket = null) {
    $con = Doctrine_Manager::connection();
    $con->beginTransaction();
    try {
      $con->execute('SELECT id FROM sf_guard_user WHERE id = ? FOR UPDATE', [$ownerId])->closeCursor();
      $key = self::PREFIX . $ownerId;
      $row = $con->fetchAssoc('SELECT id, value FROM store WHERE key_ = ? FOR UPDATE', [$key]);
      $window = $row ? json_decode($row[0]['value'], true, flags: JSON_THROW_ON_ERROR) : null;
      $owner = Doctrine_Core::getTable('sfGuardUser')->find($ownerId);
      if ($window && $now >= $window['end']) {
        if ($window['additional']) {
          self::send($owner, $window['widget'], self::SUMMARY);
        }
        $con->exec('DELETE FROM store WHERE id = ?', [$row[0]['id']]);
        $window = null;
      }
      if ($ticket) {
        if (!$window) {
          self::send($owner, $ticket->getWidgetId(), 'Ticket-Notification');
          $window = ['end' => $now + 86400, 'widget' => $ticket->getWidgetId(), 'additional' => false];
          $con->exec('INSERT INTO store (key_, value) VALUES (?, ?)', [$key, json_encode($window)]);
        } elseif (!$window['additional']) {
          $window['additional'] = true;
          $con->exec('UPDATE store SET value = ? WHERE id = ?', [json_encode($window), $row[0]['id']]);
        }
      }
      $con->commit();
    } catch (Throwable $e) {
      $con->rollback();
      throw $e;
    }
  }

  private static function send($user, $widgetId, $subject, $ticketId = null) {
    if (!$user || !$user->getIsActive() || !($recipient = $user->getSwiftEmail())) {
      return;
    }
    $dashboard = rtrim(sfConfig::get('app_web_url'), '/') . '/dashboard';
    $body = match ($subject) {
      self::SUMMARY => 'Additional deletion requests arrived in the past 24 hours.',
      self::ESCALATION => 'A deletion request remains unresolved. Follow up with the responsible data owner.',
      default => 'A deletion request needs your attention.',
    };
    $body .= " Sign in to review the dashboard.\n\n[Go to dashboard]($dashboard)";
    $from = UtilMail::getDefaultFrom();
    if (!$from) {
      $widget = Doctrine_Core::getTable('Widget')->find($widgetId);
      $from = $widget ? $widget->getFrom() : $user->getSwiftEmail();
    }
    UtilMail::send('Ticket', 'User-' . $user->getId(), $from, $recipient, $subject, $body, null, null, [], null, [], true,
      $ticketId ? new TicketNoticeMessage($ticketId) : null);
  }

  public static function run($limit) {
    $now = time();
    $con = Doctrine_Manager::connection();
    $windows = $con->fetchColumn("SELECT key_ FROM store WHERE key_ LIKE 'deletion.window.%'
      AND JSON_EXTRACT(IF(JSON_VALID(value), value, '{}'), '$.end') <= $now ORDER BY id LIMIT $limit");
    foreach ($windows as $key) {
      self::ownerWindow((int) substr($key, strlen(self::PREFIX)), $now);
    }

    $cutoffs = [];
    $conditions = [];
    foreach (self::DEADLINES as $stage => $key) {
      $field = StoreTable::$meta['deletion_deadlines']['fields'][$key];
      $setting = StoreTable::getInstance()->findByKey($key);
      $days = $setting ? $setting->getValue() : $field['default'];
      $cutoffs[$stage] = gmdate('Y-m-d H:i:s', $now - 86400 * $days);
      $conditions[] = "(created_at <= ? AND COALESCE(JSON_EXTRACT(data_json, '$.stage'), 0) < $stage)";
    }
    $due = 'kind = ? AND status IN (1,2,3) AND (' . implode(' OR ', $conditions) . ')';
    $params = [TicketTable::KIND_SIGNING_DELETED, ...array_values($cutoffs)];
    $ids = $con->fetchColumn("SELECT id FROM ticket WHERE $due ORDER BY created_at, id LIMIT $limit", $params);
    foreach ($ids as $id) {
      $con->beginTransaction();
      try {
        $rows = $con->fetchAssoc("SELECT * FROM ticket WHERE id = ? AND $due FOR UPDATE", [$id, ...$params]);
        if ($rows) {
          self::followUp($con, $rows[0], $cutoffs);
        }
        $con->commit();
      } catch (Throwable $e) {
        $con->rollback();
        throw $e;
      }
    }
  }

  private static function followUp($con, $ticket, $cutoffs) {
    $previous = json_decode($ticket['data_json'] ?? '{}', true)['stage'] ?? 0;
    $stage = 0;
    foreach ($cutoffs as $step => $cutoff) {
      if ($ticket['created_at'] <= $cutoff) {
        $stage = $step;
      }
    }
    if ($stage >= self::ESCALATED && $previous < self::ESCALATED) {
      $admins = Doctrine_Core::getTable('sfGuardUser')->createQuery('u')
        ->where('u.is_active = 1 AND u.is_super_admin = 1')->execute();
      foreach ($admins as $admin) {
        self::send($admin, $ticket['widget_id'], self::ESCALATION, $ticket['id']);
      }
    } elseif ($stage < self::ESCALATED && $ticket['to_id']) {
      self::send(Doctrine_Core::getTable('sfGuardUser')->find($ticket['to_id']), $ticket['widget_id'], self::REMINDER, $ticket['id']);
    }
    $con->exec('UPDATE ticket SET data_json = ?, text = ?, updated_at = UTC_TIMESTAMP() WHERE id = ?',
      [json_encode(['stage' => $stage]), $stage === self::REDACTED ? null : $ticket['text'], $ticket['id']]);
  }
}
