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
$summary = null;
try {
    $summary = $db->query("SELECT CAST(COUNT_STAR AS CHAR), CAST(SUM_TIMER_WAIT AS CHAR)
        FROM performance_schema.events_statements_summary_global_by_event_name
        WHERE EVENT_NAME LIKE 'statement/sql/%' ORDER BY EVENT_NAME")->fetchAll(PDO::FETCH_NUM);
} catch (PDOException) {
    // Missing access is distinct from an empty workload.
}
$receiver = is_file('/tmp/otel-counts') ? json_decode(file_get_contents('/tmp/otel-counts'), true) : [];
$clients = $receiver['window'] ?? [];
$resources = ['receiver' => $receiver['receiverCpuUs'] ?? 0];
foreach (file('/sys/fs/cgroup/cpu.stat') as $line) {
    if (str_starts_with($line, 'usage_usec ')) $resources['cpu'] = (int) substr($line, 11);
}
$resources['peak'] = (int) file_get_contents('/sys/fs/cgroup/memory.peak');
foreach (file('/proc/net/dev') as $line) {
    if (!str_contains($line, ':')) continue;
    [$device, $stats] = explode(':', $line);
    $values = preg_split('/\s+/', trim($stats));
    $resources[trim($device)] = (int) $values[0] + (int) $values[8];
}
return compact('events', 'files', 'bytes', 'summary', 'clients', 'resources');
