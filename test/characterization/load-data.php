<?php
$cache = '/app/cache/sf_tag_cache';
$log = '/tmp/load.jsonl';
if (isset($params['probe'])) {
    file_put_contents('/tmp/cache-probe', $params['probe']);
} elseif (is_file('/tmp/cache-probe')) {
    unlink('/tmp/cache-probe');
}
if (!empty($params['reset']) && is_dir($cache)) {
    if (!rename($cache, '/tmp/setup-cache-' . bin2hex(random_bytes(6)))) throw new RuntimeException();
}
$files = is_dir($cache) ? iterator_count(new RecursiveIteratorIterator(
    new RecursiveDirectoryIterator($cache, FilesystemIterator::SKIP_DOTS))) : 0;
$events = is_file($log) ? array_map(fn($line) => json_decode($line, true, flags: JSON_THROW_ON_ERROR), file($log)) : [];
file_put_contents($log, '');
$db->exec('SET SESSION information_schema_stats_expiry = 0');
$bytes = (int)$db->query('SELECT SUM(DATA_LENGTH + INDEX_LENGTH) FROM information_schema.tables
    WHERE TABLE_SCHEMA = DATABASE()')->fetchColumn();
return compact('events', 'files', 'bytes');
