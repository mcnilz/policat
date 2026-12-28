<?php
$files = glob('/tmp/spx/*');
$metadata = glob('/tmp/spx/*.json');
echo 'SPX files, metadata and bytes ' . implode(',', [count($files), count($metadata), array_sum(array_map('filesize', $files))]) . PHP_EOL;
$totals = ['PDO'=>0, 'cache'=>0, 'file'=>0, 'sleep'=>0, 'hash'=>0, 'other'=>0];
foreach ($metadata as $path) {
    $record = json_decode(file_get_contents($path), true, flags: JSON_THROW_ON_ERROR);
    if ($record['http_method'] !== 'POST' || !str_starts_with($record['http_request_uri'], '/sign/')) exit(1);
    $stream = gzopen(substr($path, 0, -5) . '.txt.gz', 'r');
    $stack = $times = [];
    $previous = 0;
    while (($line = gzgets($stream)) !== false) {
        if (trim($line) === '[functions]') break;
        if (!is_numeric($line[0])) continue;
        [$id, $start, $now] = explode(' ', trim($line));
        if ($stack) {
            $current = end($stack);
            $times[$current] = ($times[$current] ?? 0) + $now - $previous;
        }
        if ($start) $stack[] = $id;
        else array_pop($stack);
        $previous = $now;
    }
    $i = 0;
    while (($line = gzgets($stream)) !== false) {
        $group = match (true) {
            str_contains($line, 'PDO') => 'PDO',
            preg_match('/hash|crypt|password/', $line) === 1 => 'hash',
            stripos($line, 'cache') !== false => 'cache',
            preg_match('/file_|fopen|flock|fwrite|fread/', $line) === 1 => 'file',
            str_contains($line, 'sleep') => 'sleep',
            default => 'other',
        };
        $totals[$group] += $times[$i++] ?? 0;
    }
    gzclose($stream);
}
if (array_sum($totals)) echo 'SPX self time % PDO/cache/file/sleep/hash/other ' .
    implode(',', array_map(fn($n) => round(100*$n/array_sum($totals), 1), $totals)) . PHP_EOL;
foreach ($files as $file) unlink($file);
if (glob('/tmp/spx/*') || count($metadata) !== 20 || !array_sum($totals)) exit(1);
