<?php
// Receiver in the disposable PHP container. Persist only finite counts.
$file = '/tmp/otel-counts';
$counts = is_file($file) ? json_decode(file_get_contents($file), true) : [];
if (PHP_SAPI === 'cli') {
    if ($argv[1] === 'telemetry-widget') {
        $starts = $counts['starts'] ?? [];
        foreach (json_decode(file_get_contents('/exchange/ajax-windows'), true) as [$start, $end]) {
            $matches = array_filter($starts, static fn($time) => $time >= $start && $time <= $end);
            if (count($matches) !== ($argv[2] === 'zero' ? 0 : 1)) throw new Exception('Ambiguous AJAX timing');
        }
        echo "Both browser timing windows reconciled\n";
    }
    unset($counts['starts']);
    echo json_encode($counts), "\n";
    foreach (['widget', 'frontend', 'cli'] as $entry) {
        $seen = $counts[$entry] ?? [];
        $traces = $seen['traces'] ?? 0;
        if (($argv[2] === 'zero') !== ($traces === 0) || empty($seen['metrics'])
            || ($seen['logs'] ?? 0) + ($seen['suppressed'] ?? 0) !== $seen['metrics']
            || $traces !== ($seen['linked'] ?? 0)) {
            throw new Exception('Missing signal');
        }
    }
    if ($argv[1] === 'signing' && (($counts['submit.accepted'] ?? 0) !== 1
        || ($counts['confirm.confirmed'] ?? 0) !== 1 || empty($counts['preview.review']))) {
        throw new Exception('Missing signing outcome');
    }
    if (isset($counts['invalid'])) throw new Exception('Unexpected OTLP data');
    exit;
}
$signal = basename($_SERVER['REQUEST_URI']);
$payload = file_get_contents('php://input');
$data = json_decode($payload, true);
$group = array_values($data)[0][0];
if ($signal === 'metrics') {
    $metrics = array_column($group['scopeMetrics'][0]['metrics'], null, 'name');
    if (($metrics['policat.duration']['histogram']['dataPoints'][0]['count'] ?? null) !== '1') {
        $counts['invalid'] = true;
    }
}
$item = match ($signal) {
    'traces' => $group['scopeSpans'][0]['spans'][0],
    'logs' => $group['scopeLogs'][0]['logRecords'][0],
    'metrics' => $metrics['policat.executions']['sum']['dataPoints'][0],
};
$labels = array_column($item['attributes'], 'value', 'key');
$entry = $labels['entry']['stringValue'] ?? '';
if (!in_array($entry, ['widget', 'frontend', 'cli'], true)
    || preg_match('/canary|@|https?:|cookie|password|token|select |insert /i', $payload)
    || $group['resource']['attributes'] !== [['key' => 'service.name', 'value' => ['stringValue' => 'policat']]]) {
    $counts['invalid'] = true;
} else {
    $counts[$entry][$signal] = ($counts[$entry][$signal] ?? 0) + 1;
    if ($signal === 'traces' && ($labels['operation']['stringValue'] ?? '') === 'submit'
        && count($counts['starts'] ?? []) < 2) {
        $counts['starts'][] = (int) $item['startTimeUnixNano'] / 1e6;
    }
    if ($signal === 'metrics') {
        if (isset($metrics['policat.logs.suppressed'])) {
            $counts[$entry]['suppressed'] = ($counts[$entry]['suppressed'] ?? 0) + 1;
        }
        $key = $labels['operation']['stringValue'] . '.' . $labels['outcome']['stringValue'];
        if (preg_match('/^(submit|preview|confirm|frontend|widget|cli)\.(accepted|invalid|duplicate|confirmed|review|completed|error)$/D', $key)) {
            $counts[$key] = ($counts[$key] ?? 0) + 1;
        } else {
            $counts['invalid'] = true;
        }
    }
    if ($signal === 'logs' && !empty($item['traceId'])) {
        $counts[$entry]['linked'] = ($counts[$entry]['linked'] ?? 0) + 1;
    }
}
file_put_contents($file, json_encode($counts), LOCK_EX);
echo '{}';
