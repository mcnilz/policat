<?php
if (!empty($params['claim'])) {
    return $db->exec("UPDATE mail_message SET due_at=NULL, outcome='uncertain', attempts=1 WHERE outcome='ready'");
}
if (!empty($params['redacted'])) {
    return (int)$db->query("SELECT COUNT(*) FROM mail_message WHERE outcome='uncertain' AND message='' AND due_at IS NULL")->fetchColumn();
}
if (!empty($params['release'])) {
    return $db->exec("UPDATE mail_message SET due_at=0 WHERE outcome='temporary'");
}
return $db->exec("UPDATE mail_message SET due_at=UNIX_TIMESTAMP()+60, outcome='temporary', attempts=1 WHERE outcome='ready'");
