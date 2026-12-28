<?php
require 'config/ProjectConfiguration.class.php';
$config = ProjectConfiguration::getApplicationConfiguration('frontend', 'prod', false);
sfContext::createInstance($config);
$connection = Doctrine_Manager::connection();
$pdo = $connection->getDbh();
$cache = new Memcached();
$cache->addServer('memcached', 11211);
$key = 'cache-canary-' . bin2hex(random_bytes(6));
Telemetry::start('cli');
$sqlite = new PDO('sqlite::memory:');
$sqlite->query('SELECT 1');
$sqlite->prepare('SELECT ?')->execute(['sqlite-canary']);
$connection->fetchOne('SELECT 1');
$pdo->prepare('SELECT ?')->execute(['parameter-canary']);
try {
    $pdo->query('SELECT * FROM missing_canary_table');
} catch (PDOException) {
}
$cache->get($key);
$cache->set($key, 'value-canary', 10);
$cache->get($key);
$cache->delete($key);
$offline = new Memcached();
$offline->get($key);
Telemetry::finish();
