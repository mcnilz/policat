<?php
require __DIR__ . '/../../config/ProjectConfiguration.class.php';

function probe(): void {
  if (isset($_GET['early'])) {
    return;
  }
  if (isset($_GET['error'])) {
    throw new RuntimeException('exception-canary');
  }
  echo 'ok';
}

foreach (PHP_SAPI === 'cli' ? ['cli', 'cli'] : ['widget'] as $entry) {
  Telemetry::start($entry);
  try {
    probe();
  } catch (RuntimeException $error) {
    http_response_code(500);
  } finally {
    Telemetry::finish();
  }
}
