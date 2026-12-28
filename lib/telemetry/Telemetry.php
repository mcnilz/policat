<?php

use OpenTelemetry\API\Logs\LogRecord;
use OpenTelemetry\API\Trace\StatusCode;
use OpenTelemetry\Context\Context;
use OpenTelemetry\Contrib\Otlp\{LogsExporter, MetricExporter, SpanExporter};
use OpenTelemetry\SDK\Common\Attribute\Attributes;
use OpenTelemetry\SDK\Logs\LoggerProvider;
use OpenTelemetry\SDK\Logs\Processor\SimpleLogRecordProcessor;
use OpenTelemetry\SDK\Metrics\MeterProvider;
use OpenTelemetry\SDK\Metrics\MetricReader\ExportingReader;
use OpenTelemetry\SDK\Metrics\TemporalityPreference;
use OpenTelemetry\SDK\Resource\ResourceInfo;
use OpenTelemetry\SDK\Trace\SpanProcessor\SimpleSpanProcessor;
use OpenTelemetry\SDK\Trace\TracerProvider;
use Psr\Log\NullLogger;

final class Telemetry {
  private static ?string $entry = null;
  private static int $started;
  private static bool $registered = false;
  private static int $drops = 0;
  private static bool $record = false;

  public static function start(string $entry, ?Closure $commandFailed = null): void {
    if (getenv('POLICAT_OTLP_LOCAL_PROBE') !== '1'
        || !in_array($entry, ['cli', 'frontend', 'widget'], true)) {
      return;
    }
    if (!self::$registered) {
      register_shutdown_function(static function () use ($commandFailed) {
        self::finish($commandFailed && $commandFailed());
      });
      self::$registered = true;
    }
    self::$started = (int) (microtime(true) * 1e9);
    self::$entry = $entry;
    try {
      require_once __DIR__ . '/TraceBudget.php';
      self::$record = TraceBudget::admit((string) getenv('POLICAT_TRACE_STATE'),
        (string) getenv('POLICAT_TRACES_PER_MINUTE'));
    } catch (Throwable) {
      self::$record = false;
    }
  }

  public static function delivered(): void {
    --self::$drops;
  }

  public static function finish(bool $commandFailed = false): void {
    if (self::$entry === null) {
      return;
    }
    $entry = self::$entry;
    self::$entry = null;
    self::$drops = self::$record ? 3 : 2;
    $last = error_get_last();
    $failed = $commandFailed || http_response_code() >= 500 || in_array($last['type'] ?? null,
      [E_ERROR, E_PARSE, E_CORE_ERROR, E_COMPILE_ERROR, E_USER_ERROR], true);
    try {
      // Avoid loading the protobuf runtime near the application's memory ceiling.
      $limit = ini_parse_quantity(ini_get('memory_limit'));
      if ($limit <= 0 || $limit - memory_get_usage(true) >= 16 * 1024 * 1024) {
        require_once __DIR__ . '/LocalTransport.php';
        self::export($entry, $failed);
      }
    } catch (Throwable) {
      // Report only the remaining signal count, including failures before send.
    }
    if (self::$drops) {
      error_log('Local telemetry drops: ' . self::$drops);
      self::$drops = 0;
    }
  }

  private static function export(string $entry, bool $failed): void {
    $ended = (int) (microtime(true) * 1e9);
    $deadline = hrtime(true) + 150000000;
    $resource = ResourceInfo::create(Attributes::create(['service.name' => 'policat']));
    $labels = ['entry' => $entry, 'outcome' => $failed ? 'error' : 'completed'];
    $quiet = new NullLogger();
    $context = Context::getRoot();
    if (self::$record) {
      $traces = TracerProvider::builder()->setResource($resource)->setLogger($quiet)
        ->addSpanProcessor(new SimpleSpanProcessor(new SpanExporter(new LocalTransport('traces', $deadline), $quiet), $quiet))
        ->build();
      $span = $traces->getTracer('policat')->spanBuilder('policat.execution')
        ->setParent($context)->setStartTimestamp(self::$started)->setAttributes($labels)->startSpan();
      if ($failed) {
        $span->setStatus(StatusCode::STATUS_ERROR);
      }
      $span->end($ended);
      $context = $span->storeInContext($context);
    }

    $logs = LoggerProvider::builder()->setResource($resource)->setLogger($quiet)
      ->addLogRecordProcessor(new SimpleLogRecordProcessor(new LogsExporter(new LocalTransport('logs', $deadline), $quiet)))
      ->build();
    $logs->getLogger('policat')->emit((new LogRecord('policat.execution'))
      ->setAttributes($labels)->setContext($context));

    $reader = new ExportingReader(new MetricExporter(new LocalTransport('metrics', $deadline),
      TemporalityPreference::delta(), $quiet));
    $metrics = MeterProvider::builder()->setResource($resource)->setLogger($quiet)->addReader($reader)->build();
    $counter = $metrics->getMeter('policat')->createCounter('policat.executions', '1');
    $counter->add(1, $labels, Context::getRoot());
    $reader->collect();
  }
}
