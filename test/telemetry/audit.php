<?php
require __DIR__ . '/../../docker/local/audit.php';

$package = 'egulias/email-validator';
$known = ['advisoryId' => 'PKSA-q5t3-8g8c-p7t9', 'packageName' => $package];
$report = ['advisories' => [$package => [$known]], 'abandoned' => []];
if (!localAuditAllowed(1, $report, '3.2.6')) throw new Exception('Expected local exception');
foreach ([
  [1, [], '3.2.6'],
  [2, $report, '3.2.6'],
  [1, $report, '3.2.7'],
  [1, ['abandoned' => ['other' => null]] + $report, '3.2.6'],
  [1, ['advisories' => [$package => [$known, ['advisoryId' => 'unknown'] + $known]]] + $report, '3.2.6'],
  [1, ['advisories' => ['other' => [$known]]] + $report, '3.2.6'],
] as $case) {
  if (localAuditAllowed(...$case)) throw new Exception('Unexpected local exception');
}
echo "Local audit checks passed\n";
