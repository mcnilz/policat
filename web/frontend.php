<?php

require_once(dirname(__FILE__).'/../config/ProjectConfiguration.class.php');

Telemetry::start('frontend');
ProjectConfiguration::protectResponses();
$configuration = ProjectConfiguration::getApplicationConfiguration('frontend', 'prod', false);
sfContext::createInstance($configuration)->dispatch();
