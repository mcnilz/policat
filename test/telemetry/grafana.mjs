import assert from 'node:assert/strict';
import { setTimeout as sleep } from 'node:timers/promises';

const base = 'http://127.0.0.1:13000/api/datasources/proxy/uid/';
async function query(path) {
  const response = await fetch(base + path, {signal: AbortSignal.timeout(5000)});
  assert.equal(response.status, 200, path.split('/')[0]);
  return response.json();
}
for (let attempt = 0; attempt < 30; ++attempt) {
  const logs = await query('loki/loki/api/v1/query_range?query=' +
    encodeURIComponent('{service_name="policat"} |= "policat.execution"'));
  const traces = await query('tempo/api/search?tags=' + encodeURIComponent('service.name=policat'));
  const metrics = await query('prometheus/api/v1/query?query=' + encodeURIComponent('{__name__=~"policat_executions.*"}'));
  const counts = [logs.data.result.length, traces.traces?.length ?? 0, metrics.data.result.length];
  if (counts.every(n => n > 0)) {
    console.log('Grafana verified Loki, Tempo and Prometheus', counts);
    process.exit(0);
  }
  if (attempt === 29) assert.fail('Missing signals (logs, traces, metrics): ' + counts);
  await sleep(1000);
}
