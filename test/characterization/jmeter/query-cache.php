<?php
require 'config/ProjectConfiguration.class.php';
require_once 'lib/cache/FrontendQueryCache.class.php';

// Separate in-memory database. Check compatibility in both directions.
$pdo = new PDO('sqlite::memory:');
$pdo->exec('CREATE TABLE test_queries (id TEXT PRIMARY KEY, data BLOB, expire DATETIME)');
$options = [
    'connection' => Doctrine_Manager::getInstance()->openConnection($pdo, 'test-cache', false),
    'tableName' => 'test_queries',
];
$stock = new Doctrine_Cache_Db($options);
$cache = new FrontendQueryCache($options);
$first = ['sample' => 1];
$next = ['sample' => 2];
$stock->save('sample', $first);
if ($cache->fetch('sample') !== $first) throw new Exception('Existing entry unreadable');
$cache->save('sample', $next, -10);
if ($stock->fetch('sample') !== false || $stock->fetch('sample', false) !== $next) {
    throw new Exception('Expiry or payload mismatch');
}
$cache->save('sample', $first);
if ($stock->fetch('sample') !== $first || $pdo->query('SELECT expire FROM test_queries')->fetchColumn() !== null) {
    throw new Exception('Expiry not cleared');
}
$pdo->exec('PRAGMA query_only = ON');
try {
    $cache->save('sample', $next);
    throw new Exception('Unexpected write on read-only database');
} catch (Doctrine_Connection_Sqlite_Exception $error) {
    if ($stock->fetch('sample') !== $first) throw new Exception('Entry changed after failure');
}
echo "Query cache compatibility verified.\n";
