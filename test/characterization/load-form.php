<?php
$profile = $params['profile'];
$id = (int)$params['petition'];
$kind = match ($profile) {
    'email' => Petition::KIND_EMAIL_ACTION,
    'list' => Petition::KIND_EMAIL_TO_LIST,
    'pledge' => Petition::KIND_PLEDGE,
    default => Petition::KIND_PETITION,
};
$fields = [];
$list = null;
$targets = [];
if ($profile === 'minimal') {
    $fields['country'] = null;
}
if ($profile === 'extended') {
    $fields = ['post_code' => '10115', 'address' => 'Test Street 1', 'city' => 'Berlin', 'comment' => 'Protect the park'];
}
if ($profile === 'list' || $profile === 'pledge') {
    $db->exec("INSERT INTO mailing_list (name,campaign_id,created_at,updated_at)
        SELECT 'Local targets',campaign_id,NOW(),NOW() FROM petition WHERE id=$id");
    $list = (int)$db->lastInsertId();
    $db->exec("INSERT INTO contact (mailing_list_id,email,gender,firstname,lastname)
        VALUES ($list,'target@example.test',1,'Local','Target')");
    $fields[$profile === 'list' ? 'ts_1' : 'pledges'] = $db->lastInsertId();
}
if ($profile === 'email') {
    $targets[] = 'recipient@example.test';
}
if ($profile === 'email' || $profile === 'list') {
    $fields += ['email_subject' => 'Park', 'email_body' => 'Protect this park'];
    $db->prepare('UPDATE petition_text SET email_subject=?, email_body=? WHERE petition_id=?')
        ->execute(['Park','Protect this park',$id]);
}
$db->prepare('UPDATE petition SET kind=?, with_country=?, with_address=?, with_comments=?,
    mailing_list_id=?, email_targets=? WHERE id=?')
    ->execute([$kind,(int)($profile !== 'minimal'),$profile === 'extended' ? 2 : 0,
        (int)($profile === 'extended'),$list,json_encode($targets),$id]);
return (object)$fields;
