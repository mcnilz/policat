<?php

final class SupporterLink {
  private const DAYS = [
    'unsubscribe' => StoreTable::UNSUBSCRIBE_DAYS,
    'delete' => StoreTable::DELETION_DAYS,
  ];

  private static function mac(...$parts) {
    $secret = PetitionSigning::getSecretHash();
    if (!$secret) {
      throw new LogicException('Missing signing secret');
    }
    return hash_hmac('sha256', json_encode($parts, JSON_THROW_ON_ERROR), $secret);
  }

  private static function lifetime($key) {
    $setting = StoreTable::getInstance()->findByKey($key);
    return 86400 * (int) ($setting ? $setting->getValue() : StoreTable::$meta['link_lifetimes']['fields'][$key]['default']);
  }

  // Five timestamp bytes cover the entire configurable range. Each message
  // also gets its own 128-bit nonce. Neither value alone authorizes a request.
  public static function requestId() {
    $deadline = time() + self::lifetime(StoreTable::CONFIRMATION_DAYS);
    return base64_encode(substr(pack('J', $deadline), 3) . random_bytes(7));
  }

  public static function deadline($request) {
    $binary = base64_decode((string) $request, true);
    return strlen($binary) === 12 ? unpack('J', "\0\0\0" . $binary)[1] : 0;
  }

  public static function withdrawalId() {
    return base64_encode(random_bytes(12));
  }

  // Only the worker converts this authenticated placeholder to a usable link.
  public static function pending($purpose, $id, $request) {
    $deadline = $purpose === 'validate' ? self::deadline($request) : 0;
    $nonce = bin2hex(random_bytes(16));
    $binding = self::mac('request', $purpose, (string) $id, $request, $nonce);
    $payload = "$purpose-$id-$deadline-$nonce-$binding";
    return 'pending-' . $payload . '-' . self::mac('queue', $payload);
  }

  public static function dispatch($part, $now, &$lifetimes = []) {
    $body = $part->getBody();
    if (is_string($body) && str_contains($body, 'pending-')) {
      $pattern = '~pending-((validate|unsubscribe|delete)-([1-9][0-9]*)-([0-9]+)-([a-f0-9]{32})-([a-f0-9]{64}))-([a-f0-9]{64})~';
      $part->setBody(preg_replace_callback($pattern, static function ($match) use ($now, &$lifetimes) {
        [$original, $payload, $purpose, $id, $deadline, $nonce, $binding, $tag] = $match;
        if (!hash_equals(self::mac('queue', $payload), $tag)) {
          return $original;
        }
        $expires = (int) $deadline;
        if ($purpose !== 'validate') {
          $key = self::DAYS[$purpose];
          $lifetimes[$key] ??= self::lifetime($key);
          $expires = $now + $lifetimes[$key];
        }
        return "$id-$expires-$nonce-" . self::mac('link', $binding, (string) $expires);
      }, $body));
    }
    foreach ($part->getChildren() as $child) {
      if ($child instanceof Swift_Mime_MimePart) {
        self::dispatch($child, $now, $lifetimes);
      }
    }
  }

  public static function parse($code) {
    if (!is_string($code) || !preg_match('/^([1-9][0-9]{0,18})-([0-9]{10,11})-([a-f0-9]{32})-([a-f0-9]{64})$/D', $code, $parts)) {
      return null;
    }
    [$code, $id, $expires, $nonce, $tag] = $parts;
    return compact('code', 'id', 'expires', 'nonce', 'tag');
  }

  public static function valid($purpose, $parts, $request) {
    ['id' => $id, 'expires' => $expires, 'nonce' => $nonce, 'tag' => $tag] = $parts;
    $binding = self::mac('request', $purpose, $id, $request, $nonce);
    return $request && time() < $expires && hash_equals(self::mac('link', $binding, $expires), $tag);
  }

  public static function formToken($purpose, $code, $cookie) {
    return self::mac('form', $purpose, $code, $cookie);
  }
}
