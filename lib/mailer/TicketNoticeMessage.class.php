<?php

final class TicketNoticeMessage extends Swift_Message {
  public function __construct(private int $ticketId) {
    parent::__construct();
  }

  public function isOpen(PDO $db) {
    $query = $db->prepare('SELECT 1 FROM ticket WHERE id = ? AND kind = ? AND status IN (1, 2, 3)');
    $query->execute([$this->ticketId, TicketTable::KIND_SIGNING_DELETED]);
    return (bool) $query->fetchColumn();
  }
}
