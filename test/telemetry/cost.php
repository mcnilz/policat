<?php
// Synthetic single-process cost probe, run inside a network-isolated Linux container.
if (PHP_SAPI === 'cli-server') {
    file_get_contents('php://input');
    if ($_SERVER['CONTENT_TYPE'] === 'application/json') echo '{}';
    return;
}
if ($argc === 1) {
    $sink = proc_open([PHP_BINARY, '-S', '127.0.0.1:4318', __FILE__],
        [1 => ['file', '/dev/null', 'w'], 2 => ['file', '/dev/null', 'w']], $pipes);
    try {
        usleep(200000);
        foreach (['off', 'zero', 'denied', 'record'] as $mode) {
            passthru(PHP_BINARY . ' ' . escapeshellarg(__FILE__) . ' ' . $mode, $code);
            if ($code) throw new Exception('Cost probe failed');
        }
    } finally {
        proc_terminate($sink);
        proc_close($sink);
    }
    exit;
}
require '/app/config/ProjectConfiguration.class.php';
$mode = $argv[1];
$state = tempnam('/tmp', 'pace');
file_put_contents($state, hrtime(true) . "\n");
putenv("POLICAT_TRACE_STATE=$state");
putenv('POLICAT_OTLP_LOCAL_PROBE=' . ($mode === 'off' ? '0' : '1'));
putenv('POLICAT_TRACES_PER_MINUTE=' . match ($mode) {
    'record' => '6000000', 'denied' => '1', default => '0',
});

function cpuMicros(): int {
    $r = getrusage();
    return ($r['ru_utime.tv_sec'] + $r['ru_stime.tv_sec']) * 1000000
      + $r['ru_utime.tv_usec'] + $r['ru_stime.tv_usec'];
}
foreach ([1, 500] as $n) {
    memory_reset_peak_usage();
    $memory = memory_get_usage();
    $gc = gc_status();
    $cpu = cpuMicros();
    $start = hrtime(true);
    for ($i = 0; $i < $n; ++$i) {
        Telemetry::start('widget');
        Telemetry::signing('submit', 'accepted');
        Telemetry::finish();
    }
    $elapsed = hrtime(true) - $start;
    $used = cpuMicros() - $cpu;
    $after = gc_status();
    printf("%s n=%d CPU=%.2fus wall=%.2fus peakDelta=%.1fKiB endDelta=%.1fKiB cycles=%d collected=%d roots=%d\n",
        $mode, $n, $used / $n, $elapsed / $n / 1000, (memory_get_peak_usage() - $memory) / 1024,
        (memory_get_usage() - $memory) / 1024, $after['runs'] - $gc['runs'],
        $after['collected'] - $gc['collected'], $after['roots']);
}
unlink($state);
