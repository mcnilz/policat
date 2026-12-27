<?php
$token = bin2hex(random_bytes(32));
file_put_contents('/exchange/webhook', $token);
file_put_contents('config/app.yml', "\n  mail:\n    api:\n      token: '$token'\n      bounce:\n        email: email\n        id: id\n        hard_bounce: hard\n", FILE_APPEND);
