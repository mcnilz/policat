<?php
$mode = $params['mode'];
if (in_array($mode, ['before', 'control', 'uncertain', 'temporary', 'permanent'], true)) {
    $spool = new policatDoctrineSpool('MailMessage', 'messagePlain', 'getSpooledMessages');
    $message = (new Swift_Message('Queue check'))->setFrom('sender@example.test')
        ->setTo('queue@example.test')->setBody('Synthetic queue check');
    $spool->queueMessage($message);
}
if (in_array($mode, ['recover', 'retry'], true)) {
    $db->exec("UPDATE mail_message SET due_at = 0 WHERE outcome = 'temporary'");
}
if ($mode === 'status') {
    exec('php symfony policat:send-emails --status', $output, $exit);
    $report = implode(' ', $output);
    return !$exit && !str_contains($report, '@') && !str_contains($report, 'Queue check')
        && str_contains($report, 'uncertain: 1') && str_contains($report, 'permanent: 1')
        && str_contains($report, 'exhausted: 1');
}
$workers = [];
foreach (in_array($mode, ['overlap', 'retry', 'recover'], true) ? [$mode, $mode] : [$mode] as $behavior) {
    $workers[] = proc_open([PHP_BINARY, '/checks/queue-worker.php', $behavior],
        [1 => ['file', '/dev/null', 'w'], 2 => ['file', '/dev/null', 'w']], $pipes);
}
foreach ($workers as $worker) {
    $expected = in_array($mode, ['before', 'uncertain'], true) ? 73 : 0;
    if (proc_close($worker) !== $expected) {
        throw new RuntimeException('Unexpected queue worker status');
    }
}
return $db->query('SELECT attempts, outcome, IF(due_at = 0, 0, due_at - UNIX_TIMESTAMP())
    FROM mail_message ORDER BY id')->fetchAll(PDO::FETCH_NUM);
