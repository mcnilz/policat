<?php
// Receiver in the disposable PHP container. Persist only finite counts.
$file = '/tmp/otel-counts';
$counts = is_file($file) ? json_decode(file_get_contents($file), true) : [];
if (PHP_SAPI === 'cli') {
    foreach (['widget', 'frontend', 'cli'] as $entry) {
        foreach (['traces', 'logs', 'metrics'] as $signal) {
            if (empty($counts[$entry][$signal]) || $counts[$entry][$signal] !== $counts[$entry]['metrics']) {
                throw new Exception('Missing signal');
            }
        }
    }
    if (isset($counts['invalid'])) throw new Exception('Unexpected OTLP data');
    echo json_encode($counts), "\n";
    exit;
}
$signal = basename($_SERVER['REQUEST_URI']);
$payload = file_get_contents('php://input');
$data = json_decode($payload, true);
$group = array_values($data)[0][0];
$item = match ($signal) {
    'traces' => $group['scopeSpans'][0]['spans'][0],
    'logs' => $group['scopeLogs'][0]['logRecords'][0],
    'metrics' => $group['scopeMetrics'][0]['metrics'][0]['sum']['dataPoints'][0],
};
$labels = array_column($item['attributes'], 'value', 'key');
$entry = $labels['entry']['stringValue'] ?? '';
if (!in_array($entry, ['widget', 'frontend', 'cli'], true)
    || preg_match('/canary|@|https?:|cookie|password|token|select |insert /i', $payload)
    || $group['resource']['attributes'] !== [['key' => 'service.name', 'value' => ['stringValue' => 'policat']]]) {
    $counts['invalid'] = true;
} else {
    $counts[$entry][$signal] = ($counts[$entry][$signal] ?? 0) + 1;
}
file_put_contents($file, json_encode($counts), LOCK_EX);
echo '{}';
