// Run against a fresh disposable stack, before application traffic.
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { setTimeout as sleep } from 'node:timers/promises';

import { get, proxy, prom } from './query.mjs';
const logs = async expr => (await get(proxy + 'loki/loki/api/v1/query_range?query=' + encodeURIComponent(expr))).data.result;
const dashboard = (await get('dashboards/uid/policat-signing')).dashboard;
const panels = dashboard.panels;
assert.ok(panels.length >= 7);
const project = process.argv[2];
if (!/^policat-otel-[a-z0-9-]+$/.test(project)) throw new Error('Expected disposable telemetry project');
function run(rate, count, failed, operation = 'submit', delay = 30000) {
  execFileSync('docker', ['compose', '-p', project, '-f', 'docker-compose.yml', '-f', 'compose.telemetry.yaml',
    'exec', '-T', '-e', 'POLICAT_TRACES_PER_MINUTE=' + rate, 'php', 'php', '-r',
    `require "config/ProjectConfiguration.class.php";
     for ($i=0; $i<${count}; ++$i) {
       Telemetry::start("widget");
       Telemetry::signing("${operation}", "invalid");
       usleep(${delay});
       Telemetry::finish(${failed});
     }`], {timeout: 10000});
}
const filter = '{operation="submit"}';
assert.equal((await prom('policat_executions_total' + filter)).length, 0);
// Give each series an initial scrape before the measured burst.
run(12, 1, true);
run(0, 1, false);
run(0, 1, false, 'confirm', 120000);
await sleep(1500);
run(0, 12, true);
run(0, 3, false);
run(0, 4, false, 'confirm', 120000);
await sleep(3000);
for (const name of ['policat_executions_total', 'policat_duration_milliseconds_count']) {
  const result = await prom(name + filter);
  const values = Object.fromEntries(result.map(item => [item.metric.outcome, Number(item.value[1])]));
  assert.deepEqual(values, {error: 13, invalid: 4});
}
const suppressed = await prom('policat_logs_suppressed_total' + filter);
const errors = await logs(panels.find(p => p.type === 'logs').targets[0].expr);
const dropped = Number(suppressed.find(item => item.metric.outcome === 'error').value[1]);
assert.ok(dropped >= 9);
assert.ok(suppressed.some(item => item.metric.outcome === 'invalid' && Number(item.value[1]) >= 2));
assert.equal(dropped + errors.reduce((n, item) => n + item.values.length, 0), 13);
const loki = await get('datasources/uid/loki');
const tempo = await get('datasources/uid/tempo');
assert.ok(loki.jsonData.derivedFields.some(field => field.matcherRegex === 'trace_id' && field.datasourceUid === 'tempo'));
assert.equal(tempo.jsonData.tracesToLogsV2.datasourceUid, 'loki');
assert.ok(errors.some(item => !item.stream.trace_id));
const id = errors.find(item => item.stream.trace_id)?.stream.trace_id;
assert.ok(id && /^[a-f0-9]{32}$/.test(id));
const trace = await get(proxy + 'tempo/api/traces/' + id);
assert.ok(JSON.stringify(trace).includes('policat.execution'));
assert.equal((await logs('{service_name="policat"} | trace_id="' + id + '"')).length, 1);
for (const panel of panels.filter(p => p.type === 'timeseries')) {
  const series = await prom(panel.targets[0].expr);
  assert.ok(series.length, panel.title);
  if (panel.title.startsWith('p9')) {
    for (const [operation, low, high] of [['submit', 25, 75], ['confirm', 100, 150]]) {
      const ms = Number(series.find(item => item.metric.operation === operation).value[1]);
      assert.ok(ms >= low && ms <= high, panel.title);
    }
  }
  if (panel.id === 1 || panel.id === 2) {
    const increases = series.map(s => Number(s.value[1]) * 300);
    assert.ok(increases.every(n => n > 0));
    const total = increases.reduce((a, b) => a + b, 0);
    // Prometheus extrapolates one sparse interval at either end of each stream.
    assert.ok(total >= 19 && total <= 26, panel.title);
  }
}
console.log('Verified dashboard queries, 22 samples, suppressed logs and two-way trace lookup');
