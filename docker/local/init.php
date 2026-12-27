<?php
require 'config/ProjectConfiguration.class.php';
$password = trim(file_get_contents('php://stdin'));
if (strlen($password) < 32) {
    fwrite(STDERR, "Missing local administrator credential.\n");
    exit(1);
}
$config = ProjectConfiguration::getApplicationConfiguration('frontend', 'prod', false);
$manager = new sfDatabaseManager($config);
$db = Doctrine_Manager::connection()->getDbh();
$db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
if ($db->query('SELECT DATABASE()')->fetchColumn() !== 'policat') {
    exit(1);
}
if ($db->query('SHOW TABLES')->fetchColumn()) {
    fwrite(STDERR, "Database is not empty. Refusing to overwrite existing data.\n");
    exit(1);
}
$schema = file_get_contents('data/sql/schema.sql');
foreach (explode(";\n", str_replace("\r", "", $schema)) as $statement) {
    if (trim($statement) !== '') {
        $db->exec($statement);
    }
}
Doctrine_Core::loadData('/app/data/fixtures', true);
$user = new sfGuardUser();
$user->setUsername('admin@example.test');
$user->setEmailAddress('admin@example.test');
$user->setFirstName('Local');
$user->setLastName('Admin');
$user->setIsSuperAdmin(true);
$user->setIsActive(true);
$user->setPassword($password);
$user->save();
foreach (Doctrine_Core::getTable('sfGuardPermission')->findAll() as $permission) {
    $user->link('Permissions', [$permission->getId()]);
}
$user->save();
if (in_array('--demo', $argv, true)) {
    require __DIR__ . '/demo.php';
    $connection = Doctrine_Manager::connection();
    $connection->beginTransaction();
    try {
        createDemoCampaign($user);
        $connection->commit();
    } catch (Throwable $error) {
        $connection->rollback();
        throw $error;
    }
    echo "Created bilingual demo campaign.\n";
}
$version = $db->query('SELECT version FROM migration_version')->fetchColumn();
echo "Initialized schema $version and local administrator.\n";
