<?php
$ids = $params['ids'];
foreach ($params['modes'] as $action => $mode) {
    $db->prepare('UPDATE petition SET validation_required = ? WHERE id = ?')
        ->execute([$mode, $ids['actions'][$action]]);
}
if (!empty($params['withdraw'])) {
    $signing = PetitionSigningTable::getInstance()->findOneByEmail('keep@example.test');
    $con = Doctrine_Manager::connection();
    $con->beginTransaction();
    $signing->withdrawSubscription();
    $con->commit();
}
if (!empty($params['revoke'])) {
    $db->prepare('UPDATE petition_signing SET subscribe=0 WHERE fullname=? AND petition_id=?')
        ->execute(['ConcurrentRevoke', $ids['actions']['park']]);
}
foreach ($params['extra'] as $row) {
    $signing = new PetitionSigning();
    $signing->fromArray([
        'campaign_id' => $ids['campaigns'][$row['campaign']],
        'petition_id' => $ids['actions'][$row['action']],
        'petition_text_id' => $ids['translations'][$row['action']],
        'widget_id' => $ids['widgets'][$row['widget']],
        'petition_status' => Petition::STATUS_ACTIVE, 'language_id' => 'en', 'country' => 'DE',
        'status' => $row['counted'] ? PetitionSigning::STATUS_COUNTED : PetitionSigning::STATUS_PENDING,
        'subscribe' => (int) $row['optIn'], 'verified' => (int) $row['verified'],
        'bounce_error' => $row['bounceError'] ?? null, 'bounce_related_to' => $row['related'] ?? null,
        'fullname' => $row['name'], 'email' => $row['email'],
    ]);
    $signing->save();
    $db->prepare('INSERT INTO petition_signing_search (id, keyword) VALUES (?, ?)')
        ->execute([$signing->getId(), strtolower($row['name'])]);
}
return $db->query('SELECT @@session.sql_mode')->fetchColumn();
