<?php
if (!empty($params['delete'])) {
    $db->exec("INSERT INTO store (key_, value) VALUES ('email_delete_hard_bounce_immediately','1')");
}
return [
    'rows' => $db->query('SELECT id, status, verified, subscribe, bounce_hard FROM petition_signing ORDER BY id')->fetchAll(PDO::FETCH_ASSOC),
    'deleted' => (int)$db->query('SELECT SUM(deleted_hard_bounces) FROM petition')->fetchColumn(),
    'suppressed' => (int)$db->query('SELECT COUNT(*) FROM mail_suppression')->fetchColumn(),
];
