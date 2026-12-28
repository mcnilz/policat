<?php
if (PHP_SAPI === 'cli') {
    foreach (['off', 'zero', 'denied', 'record'] as $mode) {
        $samples = [];
        for ($i = 0; $i < 110; ++$i) {
            $result = json_decode(file_get_contents("http://127.0.0.1/$mode"), true, flags: JSON_THROW_ON_ERROR);
            if ($i >= 10) $samples[] = $result;
        }
        echo $mode;
        foreach (['cpu_us', 'wall_us', 'peak_KiB', 'gc_runs'] as $field) {
            $values = array_column($samples, $field);
            sort($values);
            printf(" %s p50=%.1f p95=%.1f", $field, $values[49], $values[94]);
        }
        echo "\n";
    }
    exit;
}
function cpuMicros(): int {
    $r = getrusage();
    return ($r['ru_utime.tv_sec'] + $r['ru_stime.tv_sec']) * 1000000
      + $r['ru_utime.tv_usec'] + $r['ru_stime.tv_usec'];
}
$mode = $_SERVER['REQUEST_URI'];
putenv('POLICAT_OTLP_LOCAL_PROBE=' . ($mode === '/off' ? '0' : '1'));
putenv('POLICAT_TRACE_STATE=/tmp/pace');
putenv('POLICAT_TRACES_PER_MINUTE=' . match ($mode) {
    '/record' => '6000000', '/denied' => '1', default => '0',
});
if ($mode === '/denied') file_put_contents('/tmp/pace', hrtime(true) . "\n");
require '/app/config/ProjectConfiguration.class.php';
$gc = gc_status()['runs'];
memory_reset_peak_usage();
$memory = memory_get_usage();
$start = hrtime(true);
$cpu = cpuMicros();
Telemetry::start('widget');
Telemetry::signing('submit', 'accepted');
Telemetry::finish();
echo json_encode(['cpu_us' => cpuMicros() - $cpu, 'wall_us' => (hrtime(true) - $start) / 1000,
    'peak_KiB' => (memory_get_peak_usage() - $memory) / 1024, 'gc_runs' => gc_status()['runs'] - $gc]);
