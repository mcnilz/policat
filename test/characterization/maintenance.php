<?php
$petition = (int)$params['petition'];
$now = (int)$params['now'];
if (isset($params['ages'])) {
    $update = $db->prepare('UPDATE petition_signing SET created_at=?, updated_at=?, mailed_at=?
        WHERE petition_id=? AND email=?');
    foreach ($params['ages'] as $label => $ages) {
        $update->execute([
            gmdate('Y-m-d H:i:s', $now - $ages[0]),
            gmdate('Y-m-d H:i:s', $now - $ages[1]),
            isset($ages[2]) ? gmdate('Y-m-d H:i:s', $now - $ages[2]) : null,
            $petition,
            $label . '@example.test',
        ]);
        if ($update->rowCount() !== 1) {
            throw new RuntimeException('Unexpected fixture count');
        }
    }
}

if (isset($params['task'])) {
    $task = match ($params['task']) {
        'delete' => 'policat:delete-pending',
        'recall' => 'policat:recall-pending',
    };
    putenv('MAINTENANCE_NOW=' . $now);
    $process = proc_open([
        PHP_BINARY, '-d', 'disable_functions=time', '-d', 'auto_prepend_file=/checks/maintenance-clock.php',
        'symfony', $task, '--silent=1', '--limit=2',
    ], [], $pipes);
    if (proc_close($process) !== 0) {
        throw new RuntimeException('Maintenance job failed');
    }
}

$rows = [];
$freshRetry = 0;
$query = $db->query("SELECT id, email, status, mailed_at IS NOT NULL AS mailed,
    updated_at > '" . gmdate('Y-m-d H:i:s', $now - 86400) . "' AS recent
    FROM petition_signing WHERE petition_id=$petition");
foreach ($query->fetchAll(PDO::FETCH_ASSOC) as $row) {
    $label = explode('@', $row['email'])[0];
    if ($label === 'retried') {
        $freshRetry = (int)$row['recent'];
    }
    unset($row['email'], $row['recent']);
    $rows[$label] = array_map('intval', $row);
}
return [
    'rows' => $rows,
    'freshRetry' => $freshRetry,
    'deleted' => (int)$db->query("SELECT deleted_pendings FROM petition WHERE id=$petition")->fetchColumn(),
    'queued' => (int)$db->query('SELECT COUNT(*) FROM mail_message')->fetchColumn(),
];
