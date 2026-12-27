<?php
// Only the synthetic signing is aged. The production web clock is unchanged.
$mailer = sfContext::createInstance($config)->getMailer();
$widget = WidgetTable::getInstance()->find($params['widget']);
$widget->getPetitionText()->setLanguageId('de');
$widget->getPetitionText()->save();
$signing = new PetitionSigning();
$signing->fromArray([
    'petition_id' => $widget->getPetitionId(), 'widget_id' => $widget->getId(),
    'campaign_id' => $widget->getCampaignId(), 'language_id' => 'de',
    'email' => 'expiry@example.test', 'fullname' => 'Test Supporter',
    'status' => PetitionSigning::STATUS_PENDING, 'subscribe' => PetitionSigning::SUBSCRIBE_YES,
    'petition_status' => Petition::STATUS_ACTIVE,
]);
$deadline = time() + 15;
$signing->setValidationData(base64_encode(substr(pack('J', $deadline), 3) . random_bytes(7)));
$signing->setDeleteCode(SupporterLink::withdrawalId());
$signing->save();
$links = [];
foreach (['validate', 'unsubscribe', 'delete'] as $purpose) {
    $request = $purpose === 'validate' ? $signing->getValidationData() : $signing->getDeleteCode();
    $placeholder = SupporterLink::pending($purpose, $signing->getId(), $request);
    $links[] = "/$purpose/$placeholder";
}
$message = $mailer->compose('sender@example.test', $signing->getEmail(), 'Expiring links', implode("\n", $links));
SupporterLink::dispatch($message, $deadline - 90 * 86400);
$mailer->send($message);
return $deadline;
