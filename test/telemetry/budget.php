<?php
require __DIR__ . '/../../lib/telemetry/TraceBudget.php';

function check(bool $ok): void {
  if (!$ok) throw new Exception('Trace pacing failed');
}

if (isset($argv[1])) {
  while (($tick = fgets(STDIN)) !== false) {
    echo TraceBudget::admit($argv[1], '60', static fn() => (int) $tick) ? "1\n" : "0\n";
  }
  exit;
}

$file = tempnam(sys_get_temp_dir(), 'pace');
try {
  $now = 60000000000;
  $clock = static function () use (&$now) { return $now; };
  $admit = static fn($rate) => TraceBudget::admit($file, $rate, $clock);
  check(!$admit('3'));
  file_put_contents($file, "0\n");
  foreach (['0', '-1', '', '01', '1.0', '1e2', '1 ', 'bad'] as $bad) check(!$admit($bad));
  check(!TraceBudget::admit($file . '.absent', '3', $clock));
  check($admit('3'));
  $now += 19999999999;
  check(!$admit('3'));
  ++$now;
  check($admit('3'));
  $now += 180000000000;
  check($admit('3') && !$admit('3'));
  $lock = fopen($file, 'r+');
  flock($lock, LOCK_EX);
  $now += 60000000000;
  check(!$admit('3'));
  fclose($lock);
  check($admit('3'));
  $times = [[], []];
  for ($i = 0; $i < 2400; ++$i) {
    $now += 100000000;
    $start = hrtime(true);
    $accepted = $admit('60');
    $times[(int) $accepted][] = hrtime(true) - $start;
    check($accepted === ($i % 10 === 9));
  }
  foreach ($times as $accepted => $samples) {
    sort($samples);
    printf("accepted=%d n=%d p95=%.1f us\n", $accepted, count($samples), $samples[(int)(count($samples) * .95)] / 1000);
  }
  for ($generation = 0; $generation < 2; ++$generation) {
    for ($i = 0; $i < 4; ++$i) {
      $workers[$i] = proc_open([PHP_BINARY, __FILE__, $file],
        [['pipe', 'r'], ['pipe', 'w']], $pipes);
      $streams[$i] = $pipes;
    }
    for ($tick = 1; $tick <= 240; ++$tick) {
      $now += 500000000;
      foreach ($streams as [$input]) fwrite($input, "$now\n");
      $total = 0;
      foreach ($streams as [, $output]) $total += (int) fgets($output);
      check($total === ($tick % 2 === 0 ? 1 : 0));
    }
    foreach ($streams as $i => [$input, $output]) {
      fclose($input);
      fclose($output);
      check(proc_close($workers[$i]) === 0);
    }
  }
} finally {
  unlink($file);
}
