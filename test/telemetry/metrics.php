<?php
use OpenTelemetry\Contrib\Otlp\MetricConverter;
use OpenTelemetry\SDK\Common\Attribute\Attributes;
use OpenTelemetry\SDK\Resource\ResourceInfo;

require __DIR__ . '/../../lib/vendor/autoload.php';
require __DIR__ . '/../../lib/telemetry/ExecutionMetrics.php';

$resource = ResourceInfo::create(Attributes::create(['service.name' => 'policat']));
$labels = ['entry' => 'widget', 'operation' => 'preview', 'outcome' => 'completed'];
$converter = new MetricConverter();
// The upper endpoint belongs to the lower bucket, including the last finite one.
foreach ([0 => 0, 1000000 => 0, 1000001 => 1, 10000000000 => 16, 10000000001 => 17] as $ns => $expected) {
    $batch = ExecutionMetrics::batch($resource, $labels, 1, 1 + $ns, true, null);
    $metrics = $converter->convert($batch)->getResourceMetrics()[0]->getScopeMetrics()[0]->getMetrics();
    $byName = [];
    foreach ($metrics as $metric) $byName[$metric->getName()] = $metric;
    $point = $byName['policat.duration']->getHistogram()->getDataPoints()[0];
    $counts = array_map('intval', iterator_to_array($point->getBucketCounts()));
    if (count($counts) !== 18 || array_sum($counts) !== 1 || $counts[$expected] !== 1) {
        throw new RuntimeException('Unexpected duration bucket');
    }
}
echo "OTLP duration boundaries passed.\n";
