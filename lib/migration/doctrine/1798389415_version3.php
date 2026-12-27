<?php

class Version3 extends Doctrine_Migration_Base
{
    public function up()
    {
        $pdo = Doctrine_Manager::connection()->getDbh();
        if ($pdo->query("SELECT 1 FROM mail_message WHERE due_at IS NOT NULL LIMIT 1")->fetchColumn()) {
            throw new RuntimeException('Drain due and retryable mail before adding participation links.');
        }
        $pdo->exec("CREATE TABLE mail_participation (mail_message_id BIGINT, signing_id BIGINT, purpose VARCHAR(16) NOT NULL, INDEX participation_mail_idx (signing_id, mail_message_id), PRIMARY KEY(mail_message_id, signing_id)) DEFAULT CHARACTER SET utf8 COLLATE utf8_general_ci ENGINE = INNODB;");
        $pdo->exec("CREATE TABLE mail_suppression (address_key VARCHAR(64), PRIMARY KEY(address_key)) DEFAULT CHARACTER SET utf8 COLLATE utf8_general_ci ENGINE = INNODB;");
        $pdo->exec("ALTER TABLE mail_participation ADD CONSTRAINT mail_participation_mail_message_id_mail_message_id FOREIGN KEY (mail_message_id) REFERENCES mail_message(id) ON DELETE CASCADE;");
        if (!$pdo->inTransaction()) {
            $pdo->beginTransaction();
        }
    }
}
