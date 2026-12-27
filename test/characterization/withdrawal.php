<?php
$petition = $params['petition'];
$db->prepare("UPDATE campaign c JOIN petition p ON c.id=p.campaign_id
    SET c.allow_download=1, c.data_owner_id=(SELECT id FROM sf_guard_user WHERE username='admin@example.test'),
        p.thank_you_email=? WHERE p.id=?")->execute([empty($params['exportOnly']) ? 1 : 0, $petition]);
if (!empty($params['exportOnly'])) return true;
$db->prepare("UPDATE petition_text SET email_validation_body='[Confirm](#VALIDATION-URL#) [Delete](#DISCONFIRMATION-URL#)',
    thank_you_email_subject='Local thanks', thank_you_email_body='[Unsubscribe](#UNSUBSCRIBE-URL#)'
    WHERE petition_id=?")->execute([$petition]);
return true;
