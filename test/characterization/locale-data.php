<?php
$malagasy = sfCultureInfo::getInstance('mg')->getCountries();
$albanian = sfCultureInfo::getInstance('sq')->getCountries();

$widget = new sfWidgetFormSelectDoubleList([
    'choices' => [1 => 'Associated fixture', 2 => 'Available fixture'],
]);
$html = $widget->render('probe', [1]);

$validator = new sfValidatorSchemaTimeInterval('start', 'end', ['throw_global_error' => true]);
$ordered = ['start' => '2020-01-01', 'end' => '2020-01-02'];
$accepted = $validator->clean($ordered) === $ordered;
$rejected = false;
try {
    $validator->clean(['start' => $ordered['end'], 'end' => $ordered['start']]);
} catch (sfValidatorError $expected) {
    $rejected = true;
}

return [
    'germanyInMalagasy' => $malagasy['DE'],
    'kosovoInAlbanian' => $albanian['XK'],
    'doubleListRendered' => str_contains($html, 'Associated fixture') && str_contains($html, 'Available fixture'),
    'orderedIntervalAccepted' => $accepted,
    'reversedIntervalRejected' => $rejected,
];
