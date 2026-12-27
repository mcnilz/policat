<?php
// The isolated project's CLI connects only to a loopback rejection fixture.
// The crash and successful delivery probes explicitly use the Mailpit service.
$file = 'config/factories.yml';
$config = str_replace("host: mail\n          port: 1025", "host: 127.0.0.1\n          port: 1026",
    file_get_contents($file), $matches);
if ($matches !== 1 || !file_put_contents($file, $config)) {
    exit(1);
}
