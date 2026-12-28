<?php

// One pre-provisioned regular file shared by all processes on the same host.
final class TraceBudget {
  public static function admit(string $path, string $rate, ?Closure $clock = null): bool {
    if (!preg_match('/^[1-9][0-9]{0,9}$/D', $rate) || !is_file($path)) {
      return false;
    }
    $state = @fopen($path, 'r+b');
    if (!$state) return false;
    try {
      if (!flock($state, LOCK_EX | LOCK_NB)) return false;
      $previous = fread($state, 32);
      if (!preg_match('/^(0|[1-9][0-9]{0,18})\n$/D', $previous)) return false;
      $now = $clock ? $clock() : hrtime(true);
      $spacing = intdiv(60000000000 + (int) $rate - 1, (int) $rate);
      if ($previous !== "0\n" && $now - (int) $previous < $spacing) return false;
      $next = $now . "\n";
      return rewind($state) && fwrite($state, $next) === strlen($next) && fflush($state);
    } finally {
      fclose($state);
    }
  }
}
