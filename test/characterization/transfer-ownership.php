<?php
$campaign = CampaignTable::getInstance()->find($params['campaigns']['north']);
$campaign->setDataOwnerId($params['users']['director']);
$campaign->save();
$widget = WidgetTable::getInstance()->find($params['widgets']['pine']);
$widget->setUserId($params['users']['second']);
$widget->save();
return true;
