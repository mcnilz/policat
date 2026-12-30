<?php

use OpenTelemetry\SDK\Common\Attribute\Attributes;
use OpenTelemetry\SDK\Common\Instrumentation\InstrumentationScope;
use OpenTelemetry\SDK\Metrics\Data\{Gauge, Histogram, HistogramDataPoint, Metric, NumberDataPoint, Sum, Temporality};
use OpenTelemetry\SDK\Resource\ResourceInfo;

// Each execution already has its complete delta. Give the SDK exporter those
// points directly instead of constructing a second aggregation pipeline in FPM.
final class ExecutionMetrics {
  private const BOUNDS = [1, 5, 10, 25, 50, 75, 100, 150, 200, 250, 350, 500, 750, 1000, 2000, 5000, 10000];

  /** @return list<Metric> */
  public static function batch(ResourceInfo $resource, array $labels, int $start, int $end,
      bool $suppressed, ?ClientWork $work): array {
    static $scope;
    $scope ??= new InstrumentationScope('policat', null, null, Attributes::create([]));
    $attributes = Attributes::create($labels);
    $one = new Sum([new NumberDataPoint(1, $attributes, $start, $end)], Temporality::DELTA, true);
    $ms = max(0, $end - $start) / 1e6;
    $counts = array_fill(0, count(self::BOUNDS) + 1, 0);
    $bucket = 0;
    foreach (self::BOUNDS as $upper) {
      if ($ms <= $upper) break;
      ++$bucket;
    }
    $counts[$bucket] = 1;
    $duration = new HistogramDataPoint(1, $ms, $ms, $ms, $counts, self::BOUNDS, $attributes, $start, $end);
    $batch = [
      new Metric($scope, $resource, 'policat.executions', '1', null, $one),
      new Metric($scope, $resource, 'policat.duration', 'ms', null, new Histogram([$duration], Temporality::DELTA)),
    ];
    if ($suppressed) {
      $batch[] = new Metric($scope, $resource, 'policat.logs.suppressed', '1', null, $one);
    }
    if ($queue = $work?->queue()) {
      $empty = Attributes::create([]);
      foreach (['due', 'oldest', 'observed', 'uncertain'] as $i => $name) {
        $point = new NumberDataPoint($queue[$i], $empty, 0, $end);
        $batch[] = new Metric($scope, $resource, 'policat.mail.' . $name,
          $i === 1 || $i === 2 ? 's' : '1', null, new Gauge([$point]));
      }
    }
    if ($totals = $work?->totals()) {
      $calls = $time = [];
      foreach ($totals as [$client, $result, $count, $ns]) {
        $tags = Attributes::create(['client' => $client, 'result' => $result, 'operation' => $labels['operation']]);
        $calls[] = new NumberDataPoint($count, $tags, $start, $end);
        $time[] = new NumberDataPoint($ns / 1e6, $tags, $start, $end);
      }
      $batch[] = new Metric($scope, $resource, 'policat.client.calls', '1', null, new Sum($calls, Temporality::DELTA, true));
      $batch[] = new Metric($scope, $resource, 'policat.client.time', 'ms', null, new Sum($time, Temporality::DELTA, true));
    }
    return $batch;
  }
}
