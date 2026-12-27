<?php

class MailMessageTable extends Doctrine_Table
{
  public function getSpooledMessages()
  {
    return $this->createQuery('m')->where('m.due_at <= ?', time())->orderBy('m.due_at, m.id');
  }

}