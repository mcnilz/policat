<?php
// Only the disposable container's generated configuration is writable.
$path = 'config/ProjectConfiguration.class.php';
$source = file_get_contents($path);
// Register before the entry point calls Telemetry::start(). The request
// logger runs after its shutdown callback, even when tracing is suppressed.
if (!in_array('--errors-only', $argv, true)) {
    $source = preg_replace('/^<\?php/', "<?php\nif (PHP_SAPI === 'fpm-fcgi') require '/checks/jmeter/cpu.php';", $source, 1);
}
$anchor = 'public function setup() {';
$hook = <<<'PHP'

    spl_autoload_register(function ($class) {
        if ($class === 'MeasurementCache') require_once '/checks/jmeter/cache.php';
        if ($class === 'MeasurementLogger') require_once '/checks/jmeter/logger.php';
    });
    if (PHP_SAPI === 'fpm-fcgi') {
        if (str_starts_with($_SERVER['REQUEST_URI'], '/widget/data/') && is_file('/tmp/query-race')) {
            $this->getEventDispatcher()->connect('controller.change_action', static function () {
                require_once '/checks/jmeter/query-race.php';
            });
        }
        $this->getEventDispatcher()->connect('application.throw_exception', function ($event) {
            $error = $event->getSubject();
            // Never capture request paths, SQL parameters, messages or trace arguments.
            $source = basename($error->getFile()) . ':' . $error->getLine();
            $kind = get_class($error) . ' ' . (int)$error->getCode();
            $_SERVER['LOAD_EXCEPTION'] = match (true) {
                $error instanceof sfCacheException => 'cache',
                $error instanceof Doctrine_Connection_Exception, $error instanceof PDOException => 'database',
                default => 'application',
            };
            file_put_contents('/tmp/load-failures', "$kind $source\n", FILE_APPEND | LOCK_EX);
        });
        if (!is_file('/tmp/errors-only')) {
            $this->getEventDispatcher()->connect('doctrine.configure_connection', function ($event) {
                require '/checks/jmeter/request.php';
            });
        }
    }
PHP;
file_put_contents('config/temp', str_replace($anchor, $anchor . $hook, $source));
rename('config/temp', $path);
if (in_array('--errors-only', $argv, true)) {
    touch('/tmp/errors-only');
    return;
}
$path = 'config/factories.yml';
file_put_contents($path, str_replace(
    ['sfNoCacheTagLogger', 'class: sfTaggingCache'],
    ['MeasurementLogger', 'class: MeasurementCache'],
    file_get_contents($path)
));
