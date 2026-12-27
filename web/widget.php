<?php

require_once(__DIR__ . '/../config/ProjectConfiguration.class.php');

ProjectConfiguration::protectResponses(true);
$configuration = ProjectConfiguration::getApplicationConfiguration('widget', 'prod', false);
sfContext::createInstance($configuration)->dispatch();
