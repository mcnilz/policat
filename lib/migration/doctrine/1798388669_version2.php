<?php

class Version2 extends Doctrine_Migration_Base
{
    public function up()
    {
        $pdo = Doctrine_Manager::connection()->getDbh();
        $pdo->exec("ALTER TABLE mail_message
            ADD attempts SMALLINT DEFAULT 0 NOT NULL AFTER message,
            ADD outcome VARCHAR(16) DEFAULT 'ready' NOT NULL AFTER attempts,
            ADD due_at BIGINT DEFAULT 0 AFTER outcome,
            ADD INDEX mail_due_idx (due_at, id)");
        if (!$pdo->inTransaction()) {
            $pdo->beginTransaction();
        }
    }
}
