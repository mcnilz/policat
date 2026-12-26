<?php
// Synthetic rights and counted opt-ins for access, search and export scenarios.
$users = [];
foreach ($params['accounts'] as $actor => $password) {
    $user = new sfGuardUser();
    $user->setUsername($actor . '@example.test');
    $user->setEmailAddress($user->getUsername());
    $user->setFirstName('Test');
    $user->setLastName($actor);
    $user->setIsActive(true);
    $user->setPassword($password);
    $user->save();
    $user->link('Permissions', [Doctrine_Core::getTable('sfGuardPermission')->findOneByName('user')->getId()]);
    $user->save();
    $users[$actor] = $user->getId();
}

function fixture($record, $fields) {
    $record->fromArray($fields);
    $record->save();
    return $record->getId();
}

foreach (['north' => 'manager', 'south' => 'director'] as $name => $admin) {
    $campaigns[$name] = fixture(new Campaign(), [
        'name' => $name, 'data_owner_id' => $users[$admin], 'allow_download' => 1,
    ]);
    $rights = new CampaignRights();
    $rights->fromArray(['campaign_id' => $campaigns[$name], 'user_id' => $users[$admin],
        'member' => 1, 'admin' => 1, 'active' => 1]);
    $rights->save();
}

foreach (['park' => 'north', 'lake' => 'north', 'forest' => 'south'] as $name => $scope) {
    $actions[$name] = fixture(new Petition(), [
        'campaign_id' => $campaigns[$scope], 'name' => $name, 'status' => Petition::STATUS_ACTIVE,
        'language_id' => 'en', 'nametype' => Petition::NAMETYPE_FULL,
    ]);
    $translations[$name] = fixture(new PetitionText(), [
        'petition_id' => $actions[$name], 'language_id' => 'en', 'status' => PetitionText::STATUS_ACTIVE,
        'title' => $name, 'email_validation_subject' => 'Confirm', 'email_tellyour_subject' => 'Share',
    ]);
}

$limited = ['member' => 1, 'active' => 1, 'user_id' => $users['member']];
$campaignRights = new CampaignRights();
$campaignRights->fromArray($limited + ['campaign_id' => $campaigns['north']]);
$campaignRights->save();
$actionRights = new PetitionRights();
$actionRights->fromArray($limited + ['petition_id' => $actions['park']]);
$actionRights->save();

foreach ($params['widgets'] as $label => $widget) {
    $action = $widget['action'];
    $scope = [
        'campaign_id' => $campaigns[$widget['campaign']], 'petition_id' => $actions[$action],
        'petition_text_id' => $translations[$action],
    ];
    $widgets[$label] = fixture(new Widget(), $scope + [
        'status' => Widget::STATUS_ACTIVE, 'title' => $label, 'stylings' => '{}',
        'email_validation_subject' => 'Confirm', 'user_id' => $users[$widget['owner']] ?? null,
        'data_owner' => $widget['owner'] ? WidgetTable::DATA_OWNER_YES : WidgetTable::DATA_OWNER_NO,
    ]);
    $id = fixture(new PetitionSigning(), $scope + [
        'widget_id' => $widgets[$label], 'language_id' => 'en', 'country' => 'DE',
        'status' => PetitionSigning::STATUS_COUNTED, 'petition_status' => Petition::STATUS_ACTIVE,
        'verified' => PetitionSigning::VERIFIED_YES, 'subscribe' => PetitionSigning::SUBSCRIBE_YES,
        'fullname' => $widget['name'], 'email' => $widget['email'],
    ]);
    $db->prepare('INSERT INTO petition_signing_search (id, keyword) VALUES (?, ?)')
        ->execute([$id, strtolower($widget['name'])]);
}

return compact('users', 'campaigns', 'actions', 'translations', 'widgets');
