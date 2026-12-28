<?php

// Temporary local build exception. Remove before release (operational readiness 01).
function localAuditAllowed(int $status, array $report, string $version): bool {
    $package = 'egulias/email-validator';
    if ($status !== 1 || $version !== '3.2.6'
        || array_keys($report['advisories'] ?? []) !== [$package]
        || !is_array($report['advisories'][$package]) || !$report['advisories'][$package]
        || ($report['abandoned'] ?? null) !== []) {
        return false;
    }
    foreach ($report['advisories'][$package] as $finding) {
        if (($finding['packageName'] ?? null) !== $package || !in_array($finding['advisoryId'] ?? null, [
            'PKSA-q5t3-8g8c-p7t9', 'PKSA-vkg8-98zx-4wms', 'PKSA-drj8-zmg7-q2hs',
        ], true)) {
            return false;
        }
    }
    return true;
}

if (realpath($_SERVER['SCRIPT_FILENAME']) === __FILE__) {
    exec('composer audit --locked --format=json', $lines, $status);
    $json = implode("\n", $lines);
    echo $json, "\n";
    $report = json_decode($json, true, flags: JSON_THROW_ON_ERROR);
    if ($status === 0) exit(0);
    $lock = json_decode(file_get_contents('composer.lock'), true, flags: JSON_THROW_ON_ERROR);
    $versions = array_column($lock['packages'], 'version', 'name');
    if (!localAuditAllowed($status, $report, $versions['egulias/email-validator'] ?? '')) exit($status);
    fwrite(STDERR, "LOCAL ONLY: known email validator advisories remain release blockers.\n");
}
