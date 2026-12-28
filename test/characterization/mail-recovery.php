<?php
$mode = $params['mode'];
Telemetry::start('cli');
if (in_array($mode, ['refusal', 'before', 'control', 'uncertain', 'temporary', 'permanent', 'cancel'], true)) {
    $spool = new policatDoctrineSpool('MailMessage', 'messagePlain', 'getSpooledMessages');
    $message = (new Swift_Message('Queue check'))->setFrom('sender@example.test')
        ->setTo('queue@example.test')->setBody('Synthetic queue check');
    $spool->queueMessage($message);
    if ($mode === 'cancel') MailSuppression::record('queue@example.test');
}
if ($mode === 'withdraw') {
    $signing = PetitionSigningTable::getInstance()->findOneByEmail('fern@example.test');
    $message = (new ParticipationMessage([$signing->getId()], 'target'))->setFrom('sender@example.test')
        ->setTo('queue@example.test')->setBody('Synthetic queue check');
    (new policatDoctrineSpool('MailMessage', 'messagePlain', 'getSpooledMessages'))->queueMessage($message);
}
if (in_array($mode, ['recover', 'retry'], true)) {
    $db->exec("UPDATE mail_message SET due_at = 0 WHERE outcome = 'temporary'");
}
if (getenv('POLICAT_OTLP_LOCAL_PROBE') === '1' && in_array($mode, ['before', 'overlap', 'poll'], true)) {
    Telemetry::queueStatus($db);
}
if ($mode === 'status') {
    exec('php symfony policat:send-emails --status', $output, $exit);
    $report = implode(' ', $output);
    return !$exit && !str_contains($report, '@') && !str_contains($report, 'Queue check')
        && str_contains($report, 'uncertain: 1') && str_contains($report, 'permanent: 1')
        && str_contains($report, 'exhausted: 1');
}
$reject = in_array($mode, ['temporary', 'permanent', 'retry', 'withdraw'], true);
if ($reject) {
    $fixture = stream_socket_server('tcp://127.0.0.1:1026');
}
$workers = [];
foreach (in_array($mode, ['overlap', 'retry', 'recover'], true) ? [$mode, $mode] : [$mode] as $behavior) {
    $command = $reject || $mode === 'refusal'
        ? [PHP_BINARY, 'symfony', 'policat:send-emails', '--repeats=1']
        : [PHP_BINARY, '/checks/queue-worker.php', $behavior];
    $workers[] = proc_open($command,
        [1 => ['file', '/dev/null', 'w'], 2 => ['file', '/dev/null', 'w']], $pipes);
}
if ($reject) {
    // Both workers must reach SMTP startup before either can attempt the envelope.
    $clients = [];
    foreach ($workers as $worker) {
        $client = stream_socket_accept($fixture, 8);
        stream_set_timeout($client, 5);
        $clients[] = $client;
    }
    $envelopes = 0;
    foreach ($clients as $client) {
        fwrite($client, "220 test ready\r\n");
    }
    foreach ($clients as $client) {
        while (($line = fgets($client)) !== false) {
            $verb = strtoupper(substr($line, 0, 4));
            if ($verb === 'RCPT') {
                $envelopes++;
                if ($mode === 'permanent') usleep(100000);
                if ($mode === 'withdraw') {
                    // Hold the 451 until deletion has committed during the active send.
                    $signing->delete();
                    $redacted = $db->query("SELECT COUNT(*) FROM mail_message WHERE outcome='uncertain'
                        AND message='' AND due_at IS NULL")->fetchColumn();
                    if ((int)$redacted !== 1) throw new RuntimeException('Unexpected retained payload');
                }
            }
            $response = match ($verb) {
                'RCPT' => $mode === 'permanent' ? '550 rejected' : '451 temporary',
                'QUIT' => '221 bye',
                default => '250 ok',
            };
            fwrite($client, $response . "\r\n");
            if ($verb === 'QUIT') break;
        }
        fclose($client);
    }
    fclose($fixture);
    if ($envelopes !== 1) throw new RuntimeException('Unexpected SMTP envelope count');
}
foreach ($workers as $worker) {
    $expected = in_array($mode, ['before', 'uncertain'], true) ? 73 : 0;
    if (proc_close($worker) !== $expected) {
        throw new RuntimeException('Unexpected queue worker status');
    }
}
return $db->query('SELECT attempts, outcome, IF(due_at = 0, 0, due_at - UNIX_TIMESTAMP())
    FROM mail_message ORDER BY id')->fetchAll(PDO::FETCH_NUM);
