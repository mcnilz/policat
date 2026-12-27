<?php
if (!empty($params['setup'])) {
    $db->exec("INSERT INTO store (key_, value) VALUES ('email_address','sender@example.test'), ('register_on','1')");
}
if (!empty($params['expire'])) {
    $db->exec("UPDATE sf_guard_forgot_password SET expires_at = UTC_TIMESTAMP() - INTERVAL 1 SECOND");
}
if (!empty($params['revoke'])) {
    $db->exec("UPDATE sf_guard_user SET is_super_admin=0");
    $db->exec("DELETE FROM sf_guard_user_permission");
}
return [
    'pending' => (int)$db->query('SELECT COUNT(*) FROM sf_guard_forgot_password')->fetchColumn(),
    'queued' => (int)$db->query('SELECT COUNT(*) FROM mail_message')->fetchColumn()
];
