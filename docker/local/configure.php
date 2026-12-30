<?php
foreach (['data/session', 'data/sql'] as $directory) {
    if (!is_dir($directory) && !mkdir($directory, 0700)) {
        throw new RuntimeException('Cannot initialize application scratch space');
    }
}
$seed = trim(file_get_contents('/run/secrets/application'));
$password = trim(file_get_contents('/run/secrets/password'));
$key = fn($purpose) => hash_hmac('sha256', $purpose, $seed);
file_put_contents('config/app.yml', <<<YAML
all:
  hashes:
    petition_signing: {$key('signing')}
    petition_text: {$key('text')}
    widget: {$key('widget')}
  frontend_csrf_secret: {$key('csrf')}
  web:
    url: 'http://127.0.0.1:18080'
YAML);
file_put_contents('config/databases.yml', <<<YAML
all:
  doctrine:
    class: sfDoctrineDatabase
    param:
      dsn: 'mysql:host=mysql;dbname=policat'
      username: policat
      password: '$password'
      attributes:
        default_table_collate: utf8_general_ci
        default_table_charset: utf8
YAML);
$factories = file_get_contents('config/factories.yml.dist');
$factories = preg_replace('/^ +host: mail\s*$/m', "          host: mail\n          port: 1025\n", $factories);
$factories = preg_replace('/^ +host: www\..*$/m', "          host: '127.0.0.1:18080'", $factories);
file_put_contents('config/factories.yml', str_replace('is_secure: true', 'is_secure: false', $factories));
copy('config/settings.yml.dist', 'config/settings.yml');
file_put_contents('config/properties.ini', '');
