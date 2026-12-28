<?php

use OpenTelemetry\SDK\Common\Export\TransportInterface;
use OpenTelemetry\SDK\Common\Future\{CancellationInterface, CompletedFuture, ErrorFuture, FutureInterface};

final class LocalTransport implements TransportInterface {
  public private(set) bool $accepted = false;
  private int $deadline;

  public function __construct(private string $signal) {}

  public function begin(int $deadline): void {
    $this->deadline = $deadline;
    $this->accepted = false;
  }

  public function contentType(): string {
    return 'application/json';
  }

  public function send(string $payload, ?CancellationInterface $cancellation = null): FutureInterface {
    $remaining = intdiv($this->deadline - hrtime(true), 1000000);
    $ok = false;
    if ($remaining > 0 && strlen($payload) <= 16384) {
      $curl = curl_init('http://127.0.0.1:4318/v1/' . $this->signal);
      $body = '';
      curl_setopt_array($curl, [
        CURLOPT_PROXY => '',
        CURLOPT_TIMEOUT_MS => $remaining,
        CURLOPT_HTTPHEADER => ['Content-Type: ' . $this->contentType()],
        CURLOPT_POSTFIELDS => $payload,
        CURLOPT_WRITEFUNCTION => static function ($handle, $chunk) use (&$body) {
          if (strlen($body) + strlen($chunk) > 1024) {
            return 0;
          }
          $body .= $chunk;
          return strlen($chunk);
        },
      ]);
      $ok = curl_exec($curl) && curl_getinfo($curl, CURLINFO_RESPONSE_CODE) === 200
        && in_array(trim($body), ['', '{}', '{"partialSuccess":{}}'], true);
    }
    // Never pass receiver-controlled text to SDK diagnostics.
    if (!$ok) {
      return new ErrorFuture(new RuntimeException('Local OTLP export failed'));
    }
    $this->accepted = true;
    Telemetry::delivered();
    return new CompletedFuture(null);
  }

  public function shutdown(?CancellationInterface $cancellation = null): bool {
    return true;
  }

  public function forceFlush(?CancellationInterface $cancellation = null): bool {
    return true;
  }
}
