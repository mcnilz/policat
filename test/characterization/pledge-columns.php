<?php
$db->prepare("INSERT INTO mailing_list_meta(mailing_list_id, kind, name, subst)
    SELECT mailing_list_id, ?, 'District', 'DISTRICT' FROM petition WHERE id=?")
    ->execute([MailingListMeta::KIND_FREE, $params['petition']]);
$query = $db->prepare('SELECT mailing_list_id FROM petition WHERE id=?');
$query->execute([$params['petition']]);
return $query->fetchColumn();
