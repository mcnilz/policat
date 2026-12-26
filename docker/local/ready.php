<?php
ini_set('display_errors', '0');
$service = 'mysql';
try {
    $db = new PDO('mysql:host=mysql;dbname=policat', 'policat', trim(file_get_contents('/run/secrets/password')));
    if ((int) $db->query('SELECT 1')->fetchColumn() !== 1) {
        throw new RuntimeException();
    }
    $service = 'memcached';
    $cache = new Memcached();
    $cache->addServer('memcached', 11211);
    $key = 'ready-' . bin2hex(random_bytes(8));
    if (!$cache->set($key, 'ok', 10) || $cache->get($key) !== 'ok') {
        throw new RuntimeException();
    }
    $service = 'mail';
    if (@file_get_contents('http://mail:8025/readyz') === false) {
        throw new RuntimeException();
    }
    echo "ready";
} catch (Throwable $e) {
    http_response_code(503);
    echo "Unavailable: $service";
    exit(1);
}
