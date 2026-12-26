<?php
if (@fsockopen('192.0.2.1', 443, $errno, $error, 2) || $errno !== 101) {
    throw new RuntimeException('Expected ENETUNREACH for TEST-NET-1');
}
echo "No external route\n";
$smtp = fsockopen('mail', 1025);
stream_set_timeout($smtp, 3);
function expectReply($smtp, $code) {
    if ((int) fgets($smtp) !== $code) {
        throw new RuntimeException('Unexpected SMTP response');
    }
}
expectReply($smtp, 220);
foreach ([
    'HELO example.test' => 250,
    'MAIL FROM:<probe@example.test>' => 250,
    'RCPT TO:<sink@example.test>' => 250,
    'DATA' => 354,
    "Subject: $argv[1]\r\n\r\nLocal smoke test\r\n." => 250,
    'QUIT' => 221
] as $line => $code) {
    fwrite($smtp, "$line\r\n");
    expectReply($smtp, $code);
}
