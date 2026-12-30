// Run once on a fresh isolated stack. Test both reordered and concurrent deltas.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {setTimeout as sleep} from 'node:timers/promises';
import {prom} from './query.mjs';

const project = process.argv[2];
if (!/^policat-otel-[a-z0-9-]+$/.test(project)) throw new Error('Expected disposable telemetry project');
const name = 'policat_order_check_total';
assert.equal((await prom(name)).length, 0);
const start = Date.now() - 5000;
function delta(offset) {
  const end = BigInt(start + offset) * 1000000n;
  const point = {startTimeUnixNano: String(end - 1000000n), timeUnixNano: String(end), asInt: '1'};
  const metric = {name: 'policat.order.check', sum: {aggregationTemporality: 1, isMonotonic: true, dataPoints: [point]}};
  return JSON.stringify({resourceMetrics: [{scopeMetrics: [{metrics: [metric]}]}]});
}
const rounds = [[delta(2000)], [delta(1000)], [delta(3000)]];
for (let i = 0; i < 30; ++i) {
  rounds.push(Array.from({length: 16}, (_, j) => delta(3001 + i * 16 + j)));
}
execFileSync('docker', ['compose', '-p', project, '-f', 'docker-compose.yml', '-f', 'compose.telemetry.yaml',
  'exec', '-T', 'php', 'php', '-r', `
    $multi = curl_multi_init();
    foreach (json_decode(stream_get_contents(STDIN), true, flags: JSON_THROW_ON_ERROR) as $round) {
      $handles = [];
      foreach ($round as $body) {
        $c = curl_init("http://127.0.0.1:4318/v1/metrics");
        curl_setopt_array($c, [CURLOPT_POSTFIELDS => $body, CURLOPT_TIMEOUT => 3,
          CURLOPT_HTTPHEADER => ["Content-Type: application/json"], CURLOPT_RETURNTRANSFER => true]);
        curl_multi_add_handle($multi, $c);
        $handles[] = $c;
      }
      do {
        if (curl_multi_exec($multi, $running) !== CURLM_OK) exit(1);
        if ($running) curl_multi_select($multi);
      } while ($running);
      foreach ($handles as $c) {
        if (curl_getinfo($c, CURLINFO_RESPONSE_CODE) !== 200) exit(1);
        curl_multi_remove_handle($multi, $c);
      }
    }`], {input: JSON.stringify(rounds), timeout: 15000});
await sleep(3000);
assert.deepEqual((await prom(name)).map(row => Number(row.value[1])), [rounds.flat().length]);
console.log('Reordered deltas reconciled');
