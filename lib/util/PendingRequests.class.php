<?php

// Both CLI jobs share one batch limit across participation and consent.
// Recheck the deadline under the same row lock as approval and withdrawal.
final class PendingRequests {
  public static function run($expire, $options) {
    $table = PetitionSigningTable::getInstance();
    $limit = (int) $options['limit'];
    $petitionId = (int) $options['action_id'];
    $duration = (int) $options['duration'];
    $now = time();
    $signings = $expire
      ? $table->queryPendingSigningsSinceCreation($duration, $petitionId)
      : $table->queryPendingSignings($duration, (bool) $options['once'], $petitionId);

    $choices = $table->createQuery('ps')
      ->where('ps.status = ?', PetitionSigning::STATUS_COUNTED)
      ->andWhere('ps.subscription_requested_at < ?', gmdate('Y-m-d H:i:s', $now - $duration))
      ->andWhere('(ps.subscribe = ? OR (ps.subscribe = ? AND ps.verified = ?))',
        [PetitionSigning::SUBSCRIBE_PENDING, PetitionSigning::SUBSCRIBE_YES, PetitionSigning::VERIFIED_NO])
      ->orderBy('ps.subscription_requested_at ASC, ps.id ASC');
    if ($petitionId) {
      $choices->andWhere('ps.petition_id = ?', $petitionId);
    }
    if (!$expire) {
      $choices->andWhere('ps.mailed_at IS NULL')
        ->andWhere('ps.subscription_requested_at >= ?', gmdate('Y-m-d H:i:s', $now - 14 * 86400));
    }

    $con = $table->getConnection();
    foreach ([$signings, $choices] as $due) {
      if ($limit <= 0) {
        break;
      }
      $ids = $due->copy()->select('ps.id')->limit($limit)->fetchArray();
      $limit -= count($ids);
      foreach ($ids as $row) {
        $con->beginTransaction();
        try {
          $con->execute('SELECT id FROM petition_signing WHERE id = ? FOR UPDATE', [$row['id']])->closeCursor();
          $signing = $due->copy()->andWhere('ps.id = ?', $row['id'])->fetchOne();
          if ($signing) {
            self::process($con, $signing, $expire, $now);
          }
          $con->commit();
        } catch (Throwable $e) {
          $con->rollback();
          throw $e;
        }
      }
    }
  }

  private static function process($con, PetitionSigning $signing, $expire, $now) {
    if (!$expire) {
      if (SupporterLink::deadline($signing->getValidationData()) > $now) {
        UtilEmailValidation::send($signing, 'Reminder:');
      }
      $signing->setMailedAt(gmdate('Y-m-d H:i:s', $now));
      $signing->save();
    } elseif ($signing->getStatus() == PetitionSigning::STATUS_COUNTED) {
      $signing->withdrawSubscription();
    } else {
      $con->exec('UPDATE petition SET deleted_pendings = deleted_pendings + 1 WHERE id = ?', [$signing->getPetitionId()]);
      $signing->delete();
    }
  }
}
