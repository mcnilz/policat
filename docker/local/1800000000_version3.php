<?php
// Installed only in the disposable database check.
class Version3 extends Doctrine_Migration_Base
{
    public function up()
    {
        $this->addColumn('campaign', 'migration_probe', 'integer', 4);
    }

    public function postUp()
    {
        $pdo = Doctrine_Manager::connection()->getDbh();
        // MySQL commits ALTER TABLE implicitly. Resume the runner's transaction for DML.
        if (!$pdo->inTransaction()) {
            $pdo->beginTransaction();
        }
        $pdo->exec("UPDATE campaign SET migration_probe = 42, name = 'Changed' WHERE name = 'Test'");
    }
}
