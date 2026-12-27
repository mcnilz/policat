<?php

final class LocalFormProtection {
  private const WINDOW = 600;

  private static function digest(...$parts) {
    $secret = PetitionSigning::getSecretHash();
    if (!$secret) {
      throw new LogicException('Missing installation signing secret');
    }
    return hash_hmac('sha256', json_encode($parts, JSON_THROW_ON_ERROR | JSON_INVALID_UTF8_SUBSTITUTE), $secret);
  }

  public static function registrationEnabled() {
    $setting = StoreTable::getInstance()->findByKey(StoreTable::REGISTER_ON);
    return $setting && $setting->getValue();
  }

  private static function enabled($scope) {
    $setting = StoreTable::getInstance()->findByKey($scope === 'register' ? StoreTable::REGISTRATION_CHALLENGE : StoreTable::SIGNING_CHALLENGE);
    return $setting && $setting->getValue();
  }

  public static function challenge($scope) {
    if (!self::enabled($scope)) {
      return null;
    }
    $a = random_int(2, 19);
    $b = random_int(2, 19);
    $id = (time() + self::WINDOW) . '.' . bin2hex(random_bytes(16));
    $mac = self::digest('challenge', $_SERVER['REMOTE_ADDR'], $scope, $id, (string) ($a + $b));
    return ['question' => "$a + $b =", 'ticket' => "$id.$mac"];
  }

  public static function accepts(sfWebRequest $request, $scope, $email = null) {
    $ip = $_SERVER['REMOTE_ADDR'];
    if (!self::take(self::digest('attempts', $ip, $scope), $scope === 'register' ? 10 : 120)) {
      return false;
    }
    if ($email !== null && (!is_string($email) ||
        !self::take(self::digest('address', $ip, $scope, strtolower(trim($email))), 10))) {
      return false;
    }
    if ($request->getPostParameter('contact_website', '') !== '') {
      return false;
    }
    if (!self::enabled($scope)) {
      return true;
    }
    $ticket = $request->getPostParameter('check_ticket');
    $answer = $request->getPostParameter('check_answer');
    if (!is_string($ticket) || !is_string($answer) || !preg_match('/^(\d{10})\.([0-9a-f]{32})\.([0-9a-f]{64})$/D', $ticket, $parts)) {
      return false;
    }
    $mac = self::digest('challenge', $ip, $scope, "$parts[1].$parts[2]", trim($answer));
    return time() < $parts[1] && hash_equals($mac, $parts[3]) && self::take($mac, 1);
  }

  // Bounded local shards. Keep only keyed digests, counts and expiry times.
  private static function take($key, $maximum) {
    $path = sfConfig::get('sf_cache_dir') . '/form-limit-' . substr($key, 0, 3);
    $file = fopen($path, 'c+');
    if (!$file) {
      return false;
    }
    try {
      if (!flock($file, LOCK_EX)) {
        return false;
      }
      $data = stream_get_contents($file);
      $now = time();
      $entries = $data === '' ? [] : json_decode($data, true);
      if (!is_array($entries)) {
        return false;
      }
      foreach ($entries as $id => $entry) {
        if ($entry[0] <= $now) {
          unset($entries[$id]);
        }
      }
      $entries[$key] ??= [$now + self::WINDOW, 0];
      if (count($entries) > 256 || ++$entries[$key][1] > $maximum) {
        return false;
      }
      $json = json_encode($entries, JSON_THROW_ON_ERROR);
      return rewind($file) && ftruncate($file, 0) && fwrite($file, $json) === strlen($json) && fflush($file);
    } finally {
      fclose($file);
    }
  }
}
