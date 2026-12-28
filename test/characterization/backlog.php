<?php
if (!empty($params['seed'])) {
    $spool = new policatDoctrineSpool('MailMessage', 'messagePlain', 'getSpooledMessages');
    for ($i = 0; $i < 210; $i++) {
        $message = (new Swift_Message('Queue check'))->setFrom('sender@example.test')
            ->setTo('batch@example.test')->setBody('Synthetic queue check');
        $spool->queueMessage($message);
    }
    $db->exec('UPDATE mail_message SET due_at=UNIX_TIMESTAMP()+3600 ORDER BY id LIMIT 5');
}
return array_map('intval', $db->query('SELECT COUNT(*), SUM(due_at>UNIX_TIMESTAMP()),
    (SELECT COUNT(*) FROM mail_participation) FROM mail_message')->fetch(PDO::FETCH_NUM));
