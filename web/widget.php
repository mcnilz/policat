<?php

require_once(__DIR__ . '/../config/ProjectConfiguration.class.php');

Telemetry::start('widget');
ProjectConfiguration::protectResponses(true);
$configuration = ProjectConfiguration::getApplicationConfiguration('widget', 'prod', false);
sfContext::createInstance($configuration)->dispatch();
