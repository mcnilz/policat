<?php
$petition = $params['petition'];
$contact = $params['contact'];
$secret = bin2hex(random_bytes(8));
$secret = substr($secret, 0, 15);
$db->prepare('INSERT INTO petition_contact(petition_id, contact_id, secret) VALUES (?, ?, ?)')
    ->execute([$petition, $contact, $secret]);
$db->prepare('INSERT INTO pledge_item(petition_id, status, name) VALUES (?, ?, ?)')
    ->execute([$petition, PledgeItemTable::STATUS_ACTIVE, 'Local pledge']);
$item = $db->lastInsertId();
$db->prepare('INSERT INTO pledge_text(pledge_item_id, petition_text_id, text)
    SELECT ?, id, ? FROM petition_text WHERE petition_id=?')
    ->execute([$item, 'Protect the park', $petition]);
return "/pledge/$petition/$contact/$secret";
