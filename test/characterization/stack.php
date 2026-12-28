<?php
// Read through the private Grafana proxy. Never log query results or identifiers.
function query(string $path): array {
    $request = curl_init('http://127.0.0.1:3000/api/datasources/proxy/uid/' . $path);
    curl_setopt_array($request, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 4, CURLOPT_PROXY => '']);
    $body = curl_exec($request);
    if (!$body || curl_getinfo($request, CURLINFO_RESPONSE_CODE) !== 200
        || preg_match('/canary|@example|cookie|password|token|select |insert /i', $body)) {
        throw new RuntimeException('Unexpected datasource response');
    }
    return json_decode($body, true, flags: JSON_THROW_ON_ERROR);
}

$measured = str_starts_with($argv[1], 'jmeter-');
for ($attempt = 0; $attempt < 20; ++$attempt) {
    $metrics = query('prometheus/api/v1/query?query=policat_executions_total')['data']['result'];
    $totals = ['accepted' => 0, 'confirmed' => 0, 'duplicate' => 0];
    foreach ($metrics as $row) {
        $key = $row['metric']['outcome'] ?? '';
        if (isset($totals[$key])) $totals[$key] += (int) $row['value'][1];
    }
    $logs = query('loki/loki/api/v1/query_range?query=' . rawurlencode('{service_name="policat"}'))['data']['result'];
    $traces = query('tempo/api/search?tags=' . rawurlencode('service.name=policat'))['traces'] ?? [];
    if (!$attempt) {
        echo 'Stored log streams, traces, series ', implode(',', [count($logs), count($traces), count($metrics)]), "\n";
        echo 'Initial accepted, confirmed, duplicate ', implode(',', $totals), "\n";
    }
    if ($logs && $traces && $metrics && (!$measured || array_values($totals) === [19, 19, 1])) {
        echo 'Stored accepted, confirmed, duplicate ', implode(',', $totals), "\n";
        exit;
    }
    sleep(1);
}
echo 'Final accepted, confirmed, duplicate ', implode(',', $totals), "\n";
throw new RuntimeException('Stored telemetry did not reconcile');
