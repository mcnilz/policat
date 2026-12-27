<?php
$petition = $params['petition'];
$kind = $params['kind'];
$db->prepare("INSERT INTO mailing_list (campaign_id, name, created_at, updated_at)
    SELECT campaign_id, 'Local recipients', NOW(), NOW() FROM petition WHERE id=?")->execute([$petition]);
$list = $db->lastInsertId();
$insert = $db->prepare("INSERT INTO contact
    (mailing_list_id, email, gender, firstname, lastname, language_id)
    VALUES (?, ?, 1, 'Local', ?, 'en')");
$contacts = [];
foreach (['first', 'second'] as $label) {
    $insert->execute([$list, "$kind-$label@example.test", $label]);
    $contacts[] = (int)$db->lastInsertId();
}
$db->prepare("UPDATE petition SET kind=?, mailing_list_id=?, email_targets='[]',
    from_email='sender@example.test', digest_enabled=0 WHERE id=?")
    ->execute([$kind === 'list' ? Petition::KIND_EMAIL_TO_LIST : Petition::KIND_PLEDGE, $list, $petition]);
$db->prepare("UPDATE petition_text SET email_subject='Local request', email_body='Please help'
    WHERE petition_id=?")->execute([$petition]);
if (!empty($params['deletion'])) {
    $db->prepare("UPDATE petition_text SET email_validation_body='[Confirm](#VALIDATION-URL#) [Delete](#DISCONFIRMATION-URL#)'
        WHERE petition_id=?")->execute([$petition]);
}
return $contacts;
