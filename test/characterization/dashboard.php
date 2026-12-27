<?php
if (isset($params['campaign'])) {
    $target = new MailingList();
    $target->setName('Local contacts');
    $target->setCampaignId($params['campaign']);
    $target->save();
    return $target->getId();
}
$state = require __DIR__ . '/access-state.php';
foreach (['campaign','petition','petition_text','mailing_list','target_list_rights','ticket','mail_message'] as $table) {
    $state[$table] = hash('sha256', serialize($db->query("SELECT * FROM $table ORDER BY 1")->fetchAll(PDO::FETCH_NUM)));
}
foreach (['campaign' => 'name', 'petition_text' => 'title', 'widget' => 'title', 'mailing_list' => 'name'] as $table => $column) {
    $state['values'][$table] = $db->query("SELECT $column FROM $table")->fetchAll(PDO::FETCH_COLUMN);
}
return $state;
