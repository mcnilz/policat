<?php

class Version4 extends Doctrine_Migration_Base
{
    public function up()
    {
        $pdo = Doctrine_Manager::connection()->getDbh();
        $pdo->exec("CREATE TABLE download_file (id INT, filename VARCHAR(80) NOT NULL, written_bytes BIGINT DEFAULT 0 NOT NULL, expires_at BIGINT NOT NULL, INDEX file_expiry_idx (expires_at, id), PRIMARY KEY(id)) DEFAULT CHARACTER SET utf8 COLLATE utf8_general_ci ENGINE = INNODB;");
        $pdo->exec("CREATE TABLE download_participation (download_file_id INT, signing_id BIGINT, INDEX participation_file_idx (signing_id, download_file_id), PRIMARY KEY(download_file_id, signing_id)) DEFAULT CHARACTER SET utf8 COLLATE utf8_general_ci ENGINE = INNODB;");
        $pdo->exec("ALTER TABLE download_participation ADD CONSTRAINT download_participation_download_file_id_download_file_id FOREIGN KEY (download_file_id) REFERENCES download_file(id) ON DELETE CASCADE;");
        if (!$pdo->inTransaction()) {
            $pdo->beginTransaction();
        }
        // Earlier files have no membership proof. Keep history and expire the files.
        $pdo->exec('INSERT INTO download_file (id, filename, expires_at) SELECT id, filename, 0 FROM download');
    }
}
