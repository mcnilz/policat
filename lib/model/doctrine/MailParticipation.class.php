<?php

class MailParticipation extends BaseMailParticipation {
  // Lock the queue row before cancellation. Dispatch claims that same row
  // conditionally, so even a worker that fetched it earlier must skip it.
  public static function cancel($signingId, $newsletterOnly = false) {
    $db = Doctrine_Manager::connection()->getDbh();
    $filter = $newsletterOnly ? " AND p.purpose = 'newsletter'" : '';
    $query = $db->prepare("SELECT m.id, m.due_at, m.outcome, p.purpose FROM mail_participation p
      JOIN mail_message m ON m.id = p.mail_message_id
      WHERE p.signing_id = ? $filter ORDER BY m.id FOR UPDATE");
    $query->execute([$signingId]);
    foreach ($query->fetchAll(PDO::FETCH_ASSOC) as $row) {
      if ($row['outcome'] === 'uncertain') {
        // Keep the operator-visible outcome without retaining the withdrawn payload.
        $db->prepare("UPDATE mail_message SET message = '' WHERE id = ?")->execute([$row['id']]);
        $db->prepare('DELETE FROM mail_participation WHERE mail_message_id = ?')->execute([$row['id']]);
        continue;
      }
      if ($row['purpose'] === 'digest' && $row['due_at'] !== null) {
        // Rebuild an unsent digest from the remaining participants.
        $message = Doctrine_Core::getTable('MailMessage')->find($row['id']);
        $digest = unserialize($message->getMessagePlain(), ['allowed_classes' => [ParticipationMessage::class]]);
        $ids = implode(',', array_map('intval', $digest->digestIds));
        $db->exec("UPDATE digest_email SET status = 1 WHERE id IN ($ids)");
      }
      $db->prepare('DELETE FROM mail_message WHERE id = ?')->execute([$row['id']]);
    }
  }
}
