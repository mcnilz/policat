<?php

class Version1 extends Doctrine_Migration_Base
{
    public function up()
    {
        $pdo = Doctrine_Manager::connection()->getDbh();
        $pdo->exec('ALTER TABLE petition_signing
            ADD subscription_requested_at DATETIME NULL AFTER mailed_at,
            ADD INDEX signing_subscription_due_idx (subscription_requested_at, id)');
        // MySQL commits DDL. Resume the migration transaction for the backfill.
        if (!$pdo->inTransaction()) {
            $pdo->beginTransaction();
        }
        $pdo->exec('UPDATE petition_signing SET subscription_requested_at = created_at
            WHERE status = 2 AND subscribe = 1 AND verified = 0');
        $pdo->exec("UPDATE petition_signing SET subscription_requested_at =
            COALESCE(TIMESTAMPADD(SECOND, CAST(JSON_UNQUOTE(JSON_EXTRACT(
                IF(JSON_VALID(fields), fields, '{}'), '$.subscription_requested_at')) AS UNSIGNED),
                '1970-01-01 00:00:00'), updated_at)
            WHERE subscribe = 2");
    }
}
