<?php
$profiler = new Doctrine_Connection_Profiler();
$event['connection']->addListener($profiler);
register_shutdown_function(function () use ($profiler) {
    $cpuEnd = measurementCpuUs();
    $label = match (true) {
        str_starts_with($_SERVER['REQUEST_URI'], '/api/js/') => 'script',
        str_starts_with($_SERVER['REQUEST_URI'], '/validate/') => $_SERVER['REQUEST_METHOD'] === 'POST' ? 'confirm' : 'preview',
        str_starts_with($_SERVER['REQUEST_URI'], '/campaign/data/') => 'search',
        str_starts_with($_SERVER['REQUEST_URI'], '/widget/data/') => 'export',
        str_starts_with($_SERVER['REQUEST_URI'], '/sign/') => $_SERVER['REQUEST_METHOD'] === 'POST' ? 'submit' : 'page',
        default => 'other',
    };
    $peak = memory_get_peak_usage();
    $sqlMs = $reads = $writes = $begin = $commit = $rollback = 0;
    foreach ($profiler as $e) {
        $code = $e->getCode();
        if (in_array($code, [Doctrine_Event::CONN_QUERY, Doctrine_Event::CONN_EXEC, Doctrine_Event::STMT_EXECUTE])) {
            $q = ltrim((string)$e->getQuery());
            if (preg_match('/^(SELECT|SHOW|DESCRIBE)\b/i', $q)) $reads++;
            if (preg_match('/^(UPDATE|INSERT|DELETE|REPLACE)\b/i', $q)) $writes++;
        } elseif ($code === Doctrine_Event::TX_BEGIN) $begin++;
        elseif ($code === Doctrine_Event::TX_COMMIT) $commit++;
        elseif ($code === Doctrine_Event::TX_ROLLBACK) $rollback++;
        elseif ($code !== Doctrine_Event::CONN_PREPARE) continue;
        $sqlMs += $e->getElapsedSecs() * 1000;
    }
    $row = compact('label','reads','writes','begin','commit','rollback','sqlMs','peak') + MeasurementLogger::$counts;
    $row['appUs'] = $_SERVER['LOAD_CPU_SHUTDOWN'] - $_SERVER['LOAD_CPU_START'];
    $row['shutdownUs'] = $cpuEnd - $_SERVER['LOAD_CPU_SHUTDOWN'];
    $row['start'] = $_SERVER['REQUEST_TIME_FLOAT'];
    $row['end'] = microtime(true);
    $row['status'] = http_response_code();
    $row['vanished'] = isset($_SERVER['LOAD_VANISHED']);
    $row['sample'] = filter_var($_SERVER['HTTP_X_LOAD_SAMPLE'] ?? '', FILTER_VALIDATE_INT);
    $row['exception'] = $_SERVER['LOAD_EXCEPTION'] ?? null;
    $last = error_get_last();
    $row['fatal'] = in_array($last['type'] ?? null, [E_ERROR, E_PARSE, E_CORE_ERROR, E_COMPILE_ERROR, E_USER_ERROR], true);
    file_put_contents('/tmp/load.jsonl', json_encode($row) . "\n", FILE_APPEND | LOCK_EX);
});
