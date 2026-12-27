<?php
require 'config/ProjectConfiguration.class.php';
$app = $argv[1];
$config = ProjectConfiguration::getApplicationConfiguration($app, 'prod', false);
$routing = sfContext::createInstance($config)->getRouting();
foreach (['/fb_tab','/fb_canvas','/facebook/tab','/paypal/pay/1','/paypal/pay/return/1','/paypal/pay/cancel/1'] as $url) {
    $params = $routing->findRoute($url)['parameters'];
    if ($params['module'] !== 'default' || strtolower($params['action']) !== 'error404') {
        throw new RuntimeException("Unexpected handler for $url");
    }
}
echo "$app route checks passed\n";
