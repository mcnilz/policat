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
use OpenTelemetry\SDK\Trace\SpanProcessor\BatchSpanProcessor;
use OpenTelemetry\SDK\Trace\TracerProvider;
use Psr\Log\NullLogger;

final class Telemetry {
  private static ?string $entry = null;
  private static int $started;
  private static int $offset;
  private static bool $registered = false;
  private static int $drops = 0;
  private static bool $record = false;
  private static string $operation;
  private static string $outcome;

  public static function mail(string $event, int $start): void {
    if (self::$entry !== null && class_exists(ClientWork::class, false)) ClientWork::mail($event, $start);
  }

  public static function queueStatus(PDO $db, int $uncertain): void {
    if (self::$entry === 'cli' && class_exists(ClientWork::class, false)) ClientWork::observeQueue($db, $uncertain);
  }

  public static function dashboard(string $operation): void {
    if (self::$entry === 'frontend' && in_array($operation, ['search', 'export'], true)) {
      self::$operation = $operation;
    }
  }

  public static function signing(string $operation, string $outcome): void {
    if (self::$entry === 'widget' && in_array($operation, ['submit', 'preview', 'confirm'], true)
        && in_array($outcome, ['invalid', 'accepted', 'duplicate', 'review', 'confirmed'], true)) {
      self::$operation = $operation;
      self::$outcome = $outcome;
    }
  }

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
    self::$offset = self::$started - hrtime(true);
    self::$entry = $entry;
    self::$operation = $entry;
    self::$outcome = 'completed';
    try {
      require_once __DIR__ . '/TraceBudget.php';
      self::$record = TraceBudget::admit((string) getenv('POLICAT_TRACE_STATE'),
        (string) getenv('POLICAT_TRACES_PER_MINUTE'));
      require_once __DIR__ . '/ClientWork.php';
      ClientWork::begin(self::$record);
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
    self::$drops = self::$record ? 2 : 1;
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
    $work = ClientWork::take();
    $ended = self::$offset + hrtime(true);
    $deadline = hrtime(true) + 150000000;
    // Reuse providers in CLI loops. Never retain a job's span, context or labels.
    static $resource, $quiet, $transport, $tracer, $processor, $logTransport, $logger;
    static $metricTransport, $reader, $meter, $counter, $duration, $suppressed;
    $resource ??= ResourceInfo::create(Attributes::create(['service.name' => 'policat']));
    $labels = ['entry' => $entry, 'operation' => self::$operation, 'outcome' => $failed ? 'error' : self::$outcome];
    $quiet ??= new NullLogger();
    $context = Context::getRoot();
    if (self::$record) {
      $transport ??= new LocalTransport('traces');
      $transport->begin($deadline);
      $processor ??= new BatchSpanProcessor(new SpanExporter($transport, $quiet),
        OpenTelemetry\API\Common\Time\Clock::getDefault(), maxQueueSize: 32, maxExportBatchSize: 32,
        autoFlush: false, logger: $quiet);
      $tracer ??= TracerProvider::builder()->setResource($resource)->setLogger($quiet)
        ->addSpanProcessor($processor)
        ->build()->getTracer('policat');
      $span = $tracer->spanBuilder('policat.execution')
        ->setParent($context)->setStartTimestamp(self::$started)->setAttributes($labels)->startSpan();
      if ($failed) {
        $span->setStatus(StatusCode::STATUS_ERROR);
      }
      $work?->spans($tracer, $span, self::$offset);
      $span->end($ended);
      $processor->forceFlush();
      if ($transport->accepted) $context = $span->storeInContext($context);
    }

    $state = getenv('POLICAT_TRACE_STATE');
    $emit = self::$record || (($failed || self::$outcome === 'invalid')
      && $state && TraceBudget::admit($state . '.errors', '60'));
    if ($emit) {
      ++self::$drops;
      $logTransport ??= new LocalTransport('logs');
      $logTransport->begin($deadline);
      $logger ??= LoggerProvider::builder()->setResource($resource)->setLogger($quiet)
        ->addLogRecordProcessor(new SimpleLogRecordProcessor(new LogsExporter($logTransport, $quiet)))
        ->build()->getLogger('policat');
      $logger->emit((new LogRecord('policat.execution'))
        ->setAttributes($labels)->setContext($context));
    }

    $metricTransport ??= new LocalTransport('metrics');
    $metricTransport->begin($deadline);
    $reader ??= new ExportingReader(new MetricExporter($metricTransport,
      TemporalityPreference::delta(), $quiet));
    $meter ??= MeterProvider::builder()->setResource($resource)->setLogger($quiet)
      ->addReader($reader)->build()->getMeter('policat');
    $counter ??= $meter->createCounter('policat.executions', '1');
    $counter->add(1, $labels, Context::getRoot());
    $duration ??= $meter->createHistogram('policat.duration', 'ms', advisory: [
      'ExplicitBucketBoundaries' => [1, 5, 10, 25, 50, 75, 100, 150, 200, 250, 350, 500, 750, 1000, 2000, 5000, 10000],
    ]);
    $duration->record(max(0, $ended - self::$started) / 1e6, $labels, Context::getRoot());
    if (!$emit) {
      $suppressed ??= $meter->createCounter('policat.logs.suppressed', '1');
      $suppressed->add(1, $labels, Context::getRoot());
    }
    $work?->metrics($meter, self::$operation);
    $reader->collect();
  }
}
