<?php

use OpenTelemetry\API\Trace\{SpanKind, StatusCode};
use function OpenTelemetry\Instrumentation\hook;

// Collect scalars while the application runs. Build SDK objects only at flush.
final class ClientWork {
  private static ?self $current = null;
  private static bool $installed = false;
  private array $totals = [];
  private array $samples = [];
  private int $omitted = 0;
  private ?array $queue = null;
  private int $clientSamples = 0;

  private function __construct(private bool $record) {}

  public static function begin(bool $record): void {
    self::$current = new self($record);
    if (self::$installed || !function_exists('OpenTelemetry\Instrumentation\hook')) return;
    self::$installed = true;
    // Doctrine also executes statements on a separate SQLite query cache.
    // PDOStatement does not expose its connection. Keep no strong references.
    $other = new WeakMap();
    hook(PDO::class, 'prepare', post: static function ($pdo, $_args, $statement) use ($other) {
      if ($statement instanceof PDOStatement && $pdo->getAttribute(PDO::ATTR_DRIVER_NAME) !== 'mysql') {
        $other[$statement] = true;
      }
    });
    foreach ([
      PDO::class => ['query', 'exec', 'beginTransaction', 'commit', 'rollBack'],
      PDOStatement::class => ['execute'],
      'sfTaggingCache' => ['get', 'remove', 'setTag'],
      Memcached::class => ['get', 'set', 'add', 'delete', 'replace', 'increment', 'decrement', 'flush'],
    ] as $class => $methods) {
      foreach ($methods as $method) {
        $client = match ($class) {
          Memcached::class => 'cache',
          'sfTaggingCache' => 'tagging',
          default => 'mysql',
        };
        $start = 0;
        hook($class, $method,
          pre: static function () use (&$start) { $start = hrtime(true); },
          post: static function ($object, $_args, $value, $exception) use ($client, $method, &$start, $other) {
            if (!self::$current || !$start) return;
            if ($client === 'mysql' && (isset($other[$object]) ||
                ($object instanceof PDO && $object->getAttribute(PDO::ATTR_DRIVER_NAME) !== 'mysql'))) return;
            $result = $exception || $value === false ? 'error' : 'ok';
            if ($client === 'tagging' && !$exception) {
              $result = match ($method) {
                'get' => $value === ($_args[1] ?? null) ? 'miss' : 'hit',
                'remove' => $value ? 'invalidated' : 'miss',
                default => $value ? 'written' : 'error',
              };
            }
            if ($client === 'cache' && !$exception) {
              $result = match ($object->getResultCode()) {
                Memcached::RES_NOTFOUND => 'miss',
                Memcached::RES_DATA_EXISTS, Memcached::RES_NOTSTORED => 'conflict',
                Memcached::RES_SUCCESS => match ($method) {
                  'get' => 'hit',
                  'delete', 'flush' => 'invalidated',
                  default => 'ok',
                },
                default => 'error',
              };
            }
            self::$current->add($client, $method, $result, $start);
          });
        unset($start);
      }
    }
  }

  private function add(string $client, string $method, string $result, int $start): void {
    $ns = hrtime(true) - $start;
    $key = $client . '.' . $result;
    $this->totals[$key] ??= [$client, $result, 0, 0];
    ++$this->totals[$key][2];
    $this->totals[$key][3] += $ns;
    if (!$this->record) return;
    if (count($this->samples) < 24 && ($client === 'mail' || $this->clientSamples++ < 18)) {
      $this->samples[] = [$client, $method, $result, $start, $ns];
    } else {
      ++$this->omitted;
    }
  }

  public static function mail(string $event, int $start): void {
    if (in_array($event, ['enqueue', 'claim', 'send', 'cancel', 'temporary', 'permanent', 'exhausted', 'uncertain'], true)) {
      self::$current?->add('mail', $event, $event, $start);
    }
  }

  public static function observeQueue(PDO $db): void {
    if (!self::$current) return;
    try {
      $row = $db->query("SELECT COUNT(IF(due_at <= UNIX_TIMESTAMP(), 1, NULL)),
        MAX(IF(due_at <= UNIX_TIMESTAMP(), UNIX_TIMESTAMP() -
          IF(due_at = 0, UNIX_TIMESTAMP(created_at), due_at), NULL)),
        UNIX_TIMESTAMP(), COUNT(IF(outcome = 'uncertain', 1, NULL))
        FROM mail_message")->fetch(PDO::FETCH_NUM);
      if ($row) self::$current->queue = [(int) $row[0], max(0, (int) $row[1]), (int) $row[2], (int) $row[3]];
    } catch (Throwable) {
      // Absence is not a zero observation.
    }
  }

  public static function take(): ?self {
    $work = self::$current;
    self::$current = null;
    return $work;
  }

  public function spans($tracer, $root, int $offset): void {
    $parent = $root->storeInContext(OpenTelemetry\Context\Context::getRoot());
    if ($this->omitted) $root->setAttribute('policat.omitted', $this->omitted);
    foreach ($this->samples as [$client, $method, $result, $start, $ns]) {
      $span = $tracer->spanBuilder($client . '.' . $method)->setParent($parent)
        ->setSpanKind(SpanKind::KIND_CLIENT)->setStartTimestamp($offset + $start)
        ->setAttributes(['client' => $client, 'result' => $result])->startSpan();
      if ($result === 'error') $span->setStatus(StatusCode::STATUS_ERROR);
      $span->end($offset + $start + $ns);
    }
  }

  public function metrics($meter, string $operation): void {
    static $depth, $age, $observed, $uncertain;
    if ($this->queue !== null) {
      $depth ??= $meter->createGauge('policat.mail.due', '1');
      $age ??= $meter->createGauge('policat.mail.oldest', 's');
      $observed ??= $meter->createGauge('policat.mail.observed', 's');
      $depth->record($this->queue[0]);
      $age->record($this->queue[1]);
      $observed->record($this->queue[2]);
      $uncertain ??= $meter->createGauge('policat.mail.uncertain', '1');
      $uncertain->record($this->queue[3]);
    }
    if (!$this->totals) return;
    static $calls, $time;
    $calls ??= $meter->createCounter('policat.client.calls', '1');
    $time ??= $meter->createCounter('policat.client.time', 'ms');
    foreach ($this->totals as [$client, $result, $count, $ns]) {
      $labels = compact('client', 'result', 'operation');
      $calls->add($count, $labels);
      $time->add($ns / 1e6, $labels);
    }
  }
}
