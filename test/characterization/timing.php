<?php
if (isset($_SERVER['HTTP_X_TIMED_PAIR'])) {
    register_shutdown_function(static function ($start) {
        $interval = [$start, hrtime(true)];
        file_put_contents('/tmp/intervals.jsonl', json_encode($interval) . "\n", FILE_APPEND | LOCK_EX);
    }, hrtime(true));
    if ($_SERVER['HTTP_X_TIMED_PAIR'] === 'delayed') {
        usleep(400000);
    }
}
