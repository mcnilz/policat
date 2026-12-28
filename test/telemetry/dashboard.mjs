// Run against a fresh disposable stack, before application traffic.
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { setTimeout as sleep } from 'node:timers/promises';

const root = 'http://127.0.0.1:13000/api/';
async function get(path) {
  const response = await fetch(root + path, {signal: AbortSignal.timeout(5000)});
  assert.equal(response.status, 200);
  return response.json();
}
const proxy = 'datasources/proxy/uid/';
const prom = async expr => (await get(proxy + 'prometheus/api/v1/query?query=' + encodeURIComponent(expr))).data.result;
const logs = async expr => (await get(proxy + 'loki/loki/api/v1/query_range?query=' + encodeURIComponent(expr))).data.result;
const dashboard = (await get('dashboards/uid/policat-signing')).dashboard;
const panels = dashboard.panels;
assert.ok(panels.length >= 7);
const project = process.argv[2];
if (!/^policat-otel-[a-z0-9-]+$/.test(project)) throw new Error('Expected disposable telemetry project');
function run(rate, count, failed) {
  execFileSync('docker', ['compose', '-p', project, '-f', 'docker-compose.yml', '-f', 'compose.telemetry.yaml',
    'exec', '-T', '-e', 'POLICAT_TRACES_PER_MINUTE=' + rate, 'php', 'php', '-r',
    `require "config/ProjectConfiguration.class.php";
     for ($i=0; $i<${count}; ++$i) {
       Telemetry::start("widget");
       Telemetry::signing("submit", "invalid");
       usleep(30000);
       Telemetry::finish(${failed});
     }`], {timeout: 10000});
}
const filter = '{operation="submit"}';
assert.equal((await prom('policat_executions_total' + filter)).length, 0);
run(12, 12, true);
await sleep(1500);
run(0, 1, true);
run(0, 4, false);
await sleep(3000);
for (const name of ['policat_executions_total', 'policat_duration_milliseconds_count']) {
  const result = await prom(name + filter);
  const values = Object.fromEntries(result.map(item => [item.metric.outcome, Number(item.value[1])]));
  assert.deepEqual(values, {error: 13, invalid: 4});
}
const suppressed = await prom('policat_logs_suppressed_total' + filter);
const errors = await logs(panels.find(p => p.type === 'logs').targets[0].expr);
assert.equal(Number(suppressed[0].value[1]) + errors.reduce((n, item) => n + item.values.length, 0), 13);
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
    const ms = Number(series[0].value[1]);
    assert.ok(ms >= 25 && ms <= 75, panel.title);
  }
}
console.log('Verified dashboard queries, 17 samples, suppressed logs and two-way trace lookup');
