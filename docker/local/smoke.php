<?php
$mounts = [];
foreach (file('/proc/self/mounts') as $line) {
    [, $path, $type, $options] = explode(' ', $line);
    $mounts[$path] = [$type, explode(',', $options)];
}
if (!in_array('ro', $mounts['/'][1], true) || is_writable('/app/config/ProjectConfiguration.class.php')) {
    throw new RuntimeException('Expected read-only application files');
}
foreach (['/run/policat', '/tmp', '/app/cache', '/app/log', '/app/data', '/app/web/images/action'] as $path) {
    if (($mounts[$path][0] ?? null) !== 'tmpfs' || !is_writable($path)
        || array_diff(['noexec', 'nosuid', 'nodev'], $mounts[$path][1])) {
        throw new RuntimeException('Unexpected application scratch mount');
    }
}
echo "Read-only PHP root and temporary writes verified\n";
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
