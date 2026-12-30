<?php
// getrusage is process-local. FPM handles one request per worker at a time.
function measurementCpuUs(): int {
    $r = getrusage();
    return ($r['ru_utime.tv_sec'] + $r['ru_stime.tv_sec']) * 1000000
        + $r['ru_utime.tv_usec'] + $r['ru_stime.tv_usec'];
}

$_SERVER['LOAD_CPU_START'] = measurementCpuUs();
register_shutdown_function(static function () {
    $_SERVER['LOAD_CPU_SHUTDOWN'] = measurementCpuUs();
});
