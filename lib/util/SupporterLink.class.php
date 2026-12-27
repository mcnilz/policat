<?php

final class SupporterLink {
  private const DAYS = [
    'validate' => StoreTable::CONFIRMATION_DAYS,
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

  // The stored request identifier fits the existing 16-character fields.
  public static function requestId() {
    return base64_encode(pack('N', time()) . random_bytes(8));
  }

  // Only the worker converts this authenticated placeholder to a usable link.
  public static function pending($purpose, $id, $request) {
    $start = $purpose === 'validate' ? unpack('N', base64_decode($request))[1] : 0;
    $nonce = bin2hex(random_bytes(16));
    $binding = self::mac('request', $purpose, (string) $id, $request, $nonce);
    $payload = "$purpose-$id-$start-$nonce-$binding";
    return 'pending-' . $payload . '-' . self::mac('queue', $payload);
  }

  public static function dispatch($part, $now, &$lifetimes = []) {
    $body = $part->getBody();
    if (is_string($body) && str_contains($body, 'pending-')) {
      $pattern = '~pending-((validate|unsubscribe|delete)-([1-9][0-9]*)-([0-9]+)-([a-f0-9]{32})-([a-f0-9]{64}))-([a-f0-9]{64})~';
      $part->setBody(preg_replace_callback($pattern, static function ($match) use ($now, &$lifetimes) {
        [$original, $payload, $purpose, $id, $start, $nonce, $binding, $tag] = $match;
        if (!hash_equals(self::mac('queue', $payload), $tag)) {
          return $original;
        }
        $key = self::DAYS[$purpose];
        if (!isset($lifetimes[$key])) {
          $setting = StoreTable::getInstance()->findByKey($key);
          $lifetimes[$key] = $setting ? $setting->getValue() : StoreTable::$meta['link_lifetimes']['fields'][$key]['default'];
        }
        $days = $lifetimes[$key];
        $expires = ($start ?: $now) + 86400 * (int) $days;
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
    return $parts;
  }

  public static function valid($purpose, $parts, $request) {
    [, $id, $expires, $nonce, $tag] = $parts;
    $binding = self::mac('request', $purpose, $id, $request, $nonce);
    return $request && time() < $expires && hash_equals(self::mac('link', $binding, $expires), $tag);
  }

  public static function formToken($purpose, $code, $cookie) {
    return self::mac('form', $purpose, $code, $cookie);
  }
}
