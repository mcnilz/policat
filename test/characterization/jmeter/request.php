<?php
$profiler = new Doctrine_Connection_Profiler();
$event['connection']->addListener($profiler);
register_shutdown_function(function () use ($profiler) {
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
    $row['start'] = $_SERVER['REQUEST_TIME_FLOAT'];
    $row['end'] = microtime(true);
    file_put_contents('/tmp/load.jsonl', json_encode($row) . "\n", FILE_APPEND | LOCK_EX);
});
