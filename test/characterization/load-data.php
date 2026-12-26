<?php
$cache = '/app/cache/sf_tag_cache';
$log = '/tmp/load.jsonl';
if (!empty($params['reset']) && is_dir($cache)) {
    if (!rename($cache, '/tmp/setup-cache')) throw new RuntimeException();
}
$files = is_dir($cache) ? iterator_count(new RecursiveIteratorIterator(
    new RecursiveDirectoryIterator($cache, FilesystemIterator::SKIP_DOTS))) : 0;
$events = is_file($log) ? array_map(fn($line) => json_decode($line, true, flags: JSON_THROW_ON_ERROR), file($log)) : [];
file_put_contents($log, '');
return compact('events', 'files');
