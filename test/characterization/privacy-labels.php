<?php
$widget = WidgetTable::getInstance()->find($params['widget']);
$petition = $widget->getPetition();
$petition->setPrivacyPolicyByWidgetDataOwner(1);
$petition->save();
$text = $widget->getPetitionText();
$text->setPrivacyPolicyLinkText($params['label']);
$text->save();
$widget->setUserId($db->query('SELECT id FROM sf_guard_user WHERE is_super_admin=1')->fetchColumn());
$widget->setFromName("Example");
$widget->setFromEmail("owner@example.test");
$widget->setDataOwner(WidgetTable::DATA_OWNER_YES);
$widget->setPrivacyPolicyBody('Synthetic widget privacy terms.');
$widget->save();
return $widget->getUser()->getFullName();
