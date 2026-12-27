<?php
if (!empty($params['removeAction'])) {
    $action = PetitionTable::getInstance()->find($params['actions']['park']);
    $action->setStatus(Petition::STATUS_DELETED);
    $action->save();
    return true;
}

$campaign = CampaignTable::getInstance()->find($params['campaigns']['north']);
$campaign->setDataOwnerId($params['users']['director']);
$campaign->save();
$widget = WidgetTable::getInstance()->find($params['widgets']['pine']);
$widget->setUserId($params['users']['second']);
$widget->save();
return true;
