<?php
if (!empty($params['release'])) {
    return $db->exec("UPDATE mail_message SET due_at=0 WHERE outcome='temporary'");
}
return $db->exec("UPDATE mail_message SET due_at=UNIX_TIMESTAMP()+60, outcome='temporary', attempts=1 WHERE outcome='ready'");
