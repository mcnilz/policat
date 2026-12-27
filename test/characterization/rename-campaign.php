<?php
$widget = WidgetTable::getInstance()->find($params['widget']);
$before = $widget->getLastHash();
$campaign = $widget->getCampaign();
$campaign->setName('Renamed local campaign');
$campaign->save();
$widget->refresh(true);
return $before !== $widget->getLastHash();
