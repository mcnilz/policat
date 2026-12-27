<?php
return [
    'registration' => (int)$db->query("SELECT COUNT(*) FROM store WHERE key_='register_on' AND value='1'")->fetchColumn(),
    'accounts' => (int)$db->query('SELECT COUNT(*) FROM sf_guard_user')->fetchColumn(),
    'signings' => (int)$db->query('SELECT COUNT(*) FROM petition_signing')->fetchColumn(),
    'charged' => (int)$db->query('SELECT SUM(quota_emails) FROM petition_signing')->fetchColumn(),
    'queued' => (int)$db->query('SELECT COUNT(*) FROM mail_message')->fetchColumn(),
];
