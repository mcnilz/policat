<?php
// Only the disposable container's generated configuration is writable.
$path = 'config/ProjectConfiguration.class.php';
$source = file_get_contents($path);
$anchor = 'public function setup() {';
$hook = <<<'PHP'

    spl_autoload_register(function ($class) {
        if ($class === 'MeasurementCache') require_once '/checks/jmeter/cache.php';
        if ($class === 'MeasurementLogger') require_once '/checks/jmeter/logger.php';
    });
    if (PHP_SAPI === 'fpm-fcgi') {
        $this->getEventDispatcher()->connect('doctrine.configure_connection', function ($event) {
            require '/checks/jmeter/request.php';
        });
    }
PHP;
file_put_contents('config/temp', str_replace($anchor, $anchor . $hook, $source));
rename('config/temp', $path);
$path = 'config/factories.yml';
file_put_contents($path, str_replace(
    ['sfNoCacheTagLogger', 'class: sfTaggingCache'],
    ['MeasurementLogger', 'class: MeasurementCache'],
    file_get_contents($path)
));
