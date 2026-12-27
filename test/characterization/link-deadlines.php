<?php
// Exercise the same MIME transformation as the sender without contacting a transport.
$mailer = sfContext::createInstance($config)->getMailer();
$now = time();
$results = [];
foreach (['validate', 'unsubscribe', 'delete'] as $purpose) {
    $request = $purpose === 'validate' ? SupporterLink::requestId() : SupporterLink::withdrawalId();
    $placeholder = SupporterLink::pending($purpose, 1, $request);
    $mail = $mailer->compose();
    $mail->setBody($placeholder);
    $dispatch = $now + 3600;
    SupporterLink::dispatch($mail, $dispatch);
    $parts = SupporterLink::parse($mail->getBody());
    $results[$purpose] = [
        'seconds' => (int) $parts['expires'] - ($purpose === 'validate' ? $now : $dispatch),
        'valid' => SupporterLink::valid($purpose, $parts, $request),
        'otherRequest' => SupporterLink::valid($purpose, $parts, SupporterLink::requestId()),
        'otherPurpose' => SupporterLink::valid($purpose === 'delete' ? 'unsubscribe' : 'delete', $parts, $request),
        'queued' => SupporterLink::parse($placeholder) !== null,
    ];
    $parts['id'] = '2';
    $results[$purpose]['otherSigning'] = SupporterLink::valid($purpose, $parts, $request);
    $parts['id'] = '1';
    $parts['expires']++;
    $results[$purpose]['extended'] = SupporterLink::valid($purpose, $parts, $request);
    $old = $now - 366 * 86400;
    $request = base64_encode(substr(pack('J', $old), 3) . random_bytes(7));
    $mail->setBody(SupporterLink::pending($purpose, 1, $request));
    SupporterLink::dispatch($mail, $old);
    $results[$purpose]['expired'] = SupporterLink::valid($purpose, SupporterLink::parse($mail->getBody()), $request);
}
return $results;
