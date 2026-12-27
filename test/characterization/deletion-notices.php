<?php
$now = (int)$params['now'];
if (isset($params['create'])) {
    sfContext::createInstance($config);
    $owner = Doctrine_Core::getTable('sfGuardUser')->findOneByUsername($params['create'] . '@example.test');
    if (!$owner) {
        $owner = new sfGuardUser();
        $owner->setUsername('owner@example.test');
        $owner->setEmailAddress($owner->getUsername());
        $owner->setIsActive(true);
        $owner->setPassword(bin2hex(random_bytes(24)));
        $owner->save();
    }
    $ticket = TicketTable::getInstance()->generate([
        TicketTable::CREATE_KIND => TicketTable::KIND_SIGNING_DELETED,
        TicketTable::CREATE_AUTO_FROM => false,
        TicketTable::CREATE_WIDGET => Doctrine_Core::getTable('Widget')->find($params['widget']),
        TicketTable::CREATE_TEXT => 'erase' . $params['number'] . '@example.test',
        TicketTable::CREATE_TO => $owner
    ]);
    $ticket->setCreatedAt(gmdate('Y-m-d H:i:s', $now));
    $ticket->save();
    $ticket->notifyAdmin();
} elseif (!empty($params['close'])) {
    $db->prepare('DELETE FROM ticket WHERE text=?')->execute(['erase' . $params['close'] . '@example.test']);
} elseif (!empty($params['run'])) {
    putenv('MAINTENANCE_NOW=' . $now);
    $process = proc_open([PHP_BINARY, '-d', 'disable_functions=time', '-d',
        'auto_prepend_file=/checks/maintenance-clock.php', 'symfony', 'policat:deletion-notices', '--limit=10'], [], $pipes);
    if (proc_close($process) !== 0) throw new RuntimeException('Notice maintenance failed');
}
return [
    'queued' => (int)$db->query('SELECT COUNT(*) FROM mail_message')->fetchColumn(),
    'tickets' => $db->query('SELECT text IS NULL AS cleared, data_json, status FROM ticket WHERE kind=20 ORDER BY id')->fetchAll(PDO::FETCH_ASSOC),
];
