// The disposable stack deliberately has no schema. Both entry points must return 500.
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { setTimeout as sleep } from 'node:timers/promises';

const project = process.argv[2];
if (!/^policat-otel-[a-z0-9-]+$/.test(project)) throw new Error('Expected disposable telemetry project');
async function count(name) {
  const expr = 'sum(' + name + '{operation=~"preview|frontend",outcome="error"})';
  const response = await fetch('http://127.0.0.1:13000/api/datasources/proxy/uid/prometheus/api/v1/query?query=' + encodeURIComponent(expr));
  const result = await response.json();
  return Number(result.data.result[0]?.value[1] ?? 0);
}
const names = ['policat_executions_total', 'policat_duration_milliseconds_count'];
const counts = () => Promise.all(names.map(count));
const before = await counts();
for (let round = 0; round < 2; round++) {
  if (round) {
    execFileSync('docker', ['compose', '-p', project, '-f', 'docker-compose.yml', '-f', 'compose.telemetry.yaml',
      'exec', '-T', 'php', 'kill', '-USR2', '1']);
    await sleep(2000);
  }
  for (let pair = 0; pair < 4; pair++) {
    await Promise.all(['/', '/validate/invalid'].map(async path => {
      const response = await fetch('http://127.0.0.1:18080' + path, {redirect: 'manual'});
      await response.arrayBuffer();
      assert.equal(response.status, 500);
    }));
    await sleep(50);
  }
}
await sleep(2000);
assert.deepEqual(await counts(), before.map(n => n + 16));
console.log('16 HTTP failures reconciled across FPM reload');
