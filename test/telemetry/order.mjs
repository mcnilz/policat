// Run once on a fresh isolated stack. Deliver two deltas out of order.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {setTimeout as sleep} from 'node:timers/promises';
import {prom} from './query.mjs';

const project = process.argv[2];
if (!/^policat-otel-[a-z0-9-]+$/.test(project)) throw new Error('Expected disposable telemetry project');
const name = 'policat_order_check_total';
assert.equal((await prom(name)).length, 0);
const start = Date.now() - 5000;
for (const offset of [2, 1, 3]) {
  const end = BigInt(start + offset * 1000) * 1000000n;
  const point = {startTimeUnixNano: String(end - 1000000n), timeUnixNano: String(end), asInt: '1'};
  const metric = {name: 'policat.order.check', sum: {aggregationTemporality: 1, isMonotonic: true, dataPoints: [point]}};
  execFileSync('docker', ['compose', '-p', project, '-f', 'docker-compose.yml', '-f', 'compose.telemetry.yaml',
    'exec', '-T', 'php', 'php', '-r', `$c = curl_init("http://127.0.0.1:4318/v1/metrics");
      curl_setopt_array($c, [CURLOPT_POSTFIELDS => stream_get_contents(STDIN), CURLOPT_TIMEOUT => 2,
        CURLOPT_HTTPHEADER => ["Content-Type: application/json"], CURLOPT_RETURNTRANSFER => true]);
      curl_exec($c);
      exit(curl_getinfo($c, CURLINFO_RESPONSE_CODE) === 200 ? 0 : 1);`],
  {input: JSON.stringify({resourceMetrics: [{scopeMetrics: [{metrics: [metric]}]}]})});
}
await sleep(3000);
assert.deepEqual((await prom(name)).map(row => Number(row.value[1])), [3]);
console.log('Reordered deltas reconciled');
