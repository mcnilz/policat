<?php
// Receiver in the disposable PHP container. Persist only finite counts.
$file = '/tmp/otel-counts';
$counts = is_file($file) ? json_decode(file_get_contents($file), true) : [];
if (PHP_SAPI === 'cli') {
    echo json_encode($counts), "\n";
    foreach (['widget', 'frontend', 'cli'] as $entry) {
        $seen = $counts[$entry] ?? [];
        if (empty($seen['traces']) || $seen['traces'] > ($seen['metrics'] ?? 0)
            || $seen['logs'] !== $seen['metrics'] || $seen['traces'] !== ($seen['linked'] ?? 0)) {
            throw new Exception('Missing signal');
        }
    }
    if (isset($counts['invalid'])) throw new Exception('Unexpected OTLP data');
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
    if ($signal === 'logs' && !empty($item['traceId'])) {
        $counts[$entry]['linked'] = ($counts[$entry]['linked'] ?? 0) + 1;
    }
}
file_put_contents($file, json_encode($counts), LOCK_EX);
echo '{}';
