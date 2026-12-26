<?php
require 'config/ProjectConfiguration.class.php';
$config = ProjectConfiguration::getApplicationConfiguration('frontend', 'prod', false);
$manager = new sfDatabaseManager($config);
$db = Doctrine_Manager::connection()->getDbh();
$db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
[$name, $params] = json_decode(file_get_contents('/exchange/request'), true, flags: JSON_THROW_ON_ERROR);
if (!preg_match('/^[a-z][a-z0-9-]*$/D', $name) || $name === 'job') {
    exit(1);
}
$result = require __DIR__ . "/$name.php";
file_put_contents('/exchange/temp', json_encode($result, JSON_THROW_ON_ERROR));
rename('/exchange/temp', '/exchange/result');
