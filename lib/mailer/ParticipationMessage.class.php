<?php

// Queue metadata stays out of SMTP headers. Digest mail can cover several signings.
final class ParticipationMessage extends Swift_Message {
  public function __construct(public array $signingIds, public string $purpose, public array $digestIds = []) {
    parent::__construct();
  }

  public function enqueue(MailMessage $row) {
    $connection = $row->getTable()->getConnection();
    $connection->beginTransaction();
    try {
      $db = $connection->getDbh();
      if (!$this->eligible($db)) {
        throw new RuntimeException('Participation withdrawn during scheduling');
      }
      $row->save();
      $insert = $db->prepare('INSERT INTO mail_participation (mail_message_id, signing_id, purpose) VALUES (?, ?, ?)');
      foreach ($this->signingIds as $id) {
        $insert->execute([$row->getId(), $id, $this->purpose]);
      }
      $connection->commit();
    } catch (Throwable $e) {
      $connection->rollback();
      throw $e;
    }
  }

  public function eligible(PDO $db) {
    $ids = implode(',', array_map('intval', $this->signingIds));
    $choice = $this->purpose === 'newsletter' ? ' AND subscribe <> 0' : '';
    $query = $db->query("SELECT id FROM petition_signing WHERE id IN ($ids)$choice ORDER BY id FOR UPDATE");
    return count($query->fetchAll(PDO::FETCH_COLUMN)) === count($this->signingIds);
  }
}
