<?php
sfContext::createInstance($config);
$petition = PetitionTable::getInstance()->find($params['petition']);
switch ($params['edit']) {
    case 'close':
        $petition->setEndAt('2000-01-01');
        break;
    case 'require-address':
        $petition->setEndAt(null);
        $petition->setWithAddress(2);
        break;
    case 'wording':
        $petition->setWithAddress(0);
        $text = WidgetTable::getInstance()->find($params['widget'])->getPetitionText();
        $text->setPrivacyPolicyLinkText('Updated privacy policy');
        $text->save();
        break;
}
$petition->save();
return MeasurementLogger::$counts;
