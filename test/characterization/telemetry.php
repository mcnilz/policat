<?php
// Receiver in the disposable PHP container. Persist only finite counts.
$file = '/tmp/otel-counts';
$counts = is_file($file) ? json_decode(file_get_contents($file), true) : [];
if (PHP_SAPI === 'cli') {
    if ($argv[1] === 'clients') {
        echo json_encode($counts), "\n";
        $expected = ['mysql.ok' => 2, 'mysql.error' => 1, 'cache.hit' => 1, 'cache.miss' => 1,
            'cache.ok' => 1, 'cache.invalidated' => 1, 'cache.error' => 1];
        foreach (['children', 'totals'] as $field) {
            if (($counts[$field] ?? []) != $expected) throw new Exception('Client counts differ');
        }
        if (isset($counts['invalid'])) throw new Exception('Invalid client span');
        exit;
    }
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
    foreach ($argv[1] === 'mail-recovery' ? ['cli'] : ['widget', 'frontend', 'cli'] as $entry) {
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
    if ($argv[1] === 'mail-recovery') {
        foreach (['enqueue', 'claim', 'send', 'temporary', 'permanent', 'exhausted'] as $event) {
            if (empty($counts['totals']['mail.' . $event])) throw new Exception('Missing mail outcome');
        }
        if (empty($counts['backlog']) || ($counts['queue']['due'] ?? null) !== 0
            || ($counts['queue']['oldest'] ?? null) !== 0
            || ($counts['queue']['uncertain'] ?? null) !== 1) throw new Exception('Queue did not recover');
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
    foreach (['due', 'oldest', 'observed', 'uncertain'] as $gauge) {
        $value = $metrics['policat.mail.' . $gauge]['gauge']['dataPoints'][0] ?? null;
        if ($value) $counts['queue'][$gauge] = (int) ($value['asInt'] ?? $value['asDouble']);
        if ($gauge === 'due' && !empty($counts['queue']['due'])) $counts['backlog'] = true;
    }
    foreach ($metrics['policat.client.calls']['sum']['dataPoints'] ?? [] as $point) {
        $attributes = array_column($point['attributes'], 'value', 'key');
        $key = $attributes['client']['stringValue'] . '.' . $attributes['result']['stringValue'];
        $counts['totals'][$key] = ($counts['totals'][$key] ?? 0) + (int) $point['asInt'];
    }
    foreach (['calls', 'time'] as $name) {
        foreach ($metrics['policat.client.' . $name]['sum']['dataPoints'] ?? [] as $point) {
            $attrs = array_column($point['attributes'], 'value', 'key');
            $operation = $attrs['operation']['stringValue'];
            if (!in_array($operation, ['submit', 'confirm', 'search', 'export', 'preview'], true)) continue;
            $field = $attrs['client']['stringValue'] . '.' . $name;
            $counts['window'][$operation][$field] = ($counts['window'][$operation][$field] ?? 0)
                + ($point['asInt'] ?? $point['asDouble']);
        }
    }
    if (($metrics['policat.duration']['histogram']['dataPoints'][0]['count'] ?? null) !== '1') {
        $counts['invalid'] = true;
    }
}
$item = match ($signal) {
    'traces' => array_values(array_filter($group['scopeSpans'][0]['spans'],
        static fn($span) => $span['name'] === 'policat.execution'))[0],
    'logs' => $group['scopeLogs'][0]['logRecords'][0],
    'metrics' => $metrics['policat.executions']['sum']['dataPoints'][0],
};
if ($signal === 'traces') {
    foreach ($group['scopeSpans'][0]['spans'] as $span) {
        if ($span['name'] === 'policat.execution') continue;
        if ($span['parentSpanId'] !== $item['spanId'] || $span['traceId'] !== $item['traceId']
            || $span['startTimeUnixNano'] < $item['startTimeUnixNano'] || $span['endTimeUnixNano'] > $item['endTimeUnixNano']) {
            $counts['invalid'] = true;
        }
        $attrs = array_column($span['attributes'], 'value', 'key');
        $key = $attrs['client']['stringValue'] . '.' . $attrs['result']['stringValue'];
        $counts['children'][$key] = ($counts['children'][$key] ?? 0) + 1;
    }
}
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
        if (preg_match('/^(search|export|submit|preview|confirm|frontend|widget|cli)\.(accepted|invalid|duplicate|confirmed|review|completed|error)$/D', $key)) {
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
