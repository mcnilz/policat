import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { dirname, join } from 'node:path';
import { mkdtempSync, writeFileSync, unlinkSync, rmdirSync } from 'node:fs';
import { tmpdir } from 'node:os';

const args = process.platform === 'win32'
  ? ['-d', 'extension_dir=' + join(dirname(execFileSync('php', ['-r', 'echo PHP_BINARY;']).toString()), 'ext'), '-d', 'extension=curl']
  : [];
const probe = 'test/telemetry/probe.php';
const dir = mkdtempSync(join(tmpdir(), 'policat-'));
const state = join(dir, 'budget');
writeFileSync(state, '0\n');
writeFileSync(state + '.errors', '0\n');
const env = {
  ...process.env,
  POLICAT_OTLP_LOCAL_PROBE: '1',
  POLICAT_TRACE_STATE: state,
  POLICAT_TRACES_PER_MINUTE: '600000',
  OTEL_RESOURCE_ATTRIBUTES: 'private=resource-canary',
  OTEL_SERVICE_NAME: 'service-canary',
  OTEL_PHP_AUTOLOAD_ENABLED: 'true',
};

const signals = [];
let stall = false;
const waits = [];
let reject = false;
const receiver = createServer(async (req, res) => {
  let payload = '';
  for await (const chunk of req) payload += chunk;
  signals.push([req.url, JSON.parse(payload)]);
  if (stall) {
    const start = performance.now();
    res.on('close', () => waits.push(performance.now() - start));
  } else if (reject) {
    res.writeHead(503).end('receiver-canary');
  } else {
    res.end('{}');
  }
});

async function cli(enabled, limit = '32M') {
  const child = spawn('php', [...args, '-d', 'memory_limit=' + limit, probe], {
    env: { ...env, POLICAT_OTLP_LOCAL_PROBE: enabled }, timeout: 3000,
  });
  let output = '', diagnostics = '';
  child.stdout.on('data', chunk => output += chunk);
  child.stderr.on('data', chunk => diagnostics += chunk);
  assert.equal((await once(child, 'close'))[0], 0);
  assert.equal(output, 'okok');
  return diagnostics;
}

receiver.listen(4318, '127.0.0.1');
await once(receiver, 'listening');
try {
  assert.equal(await cli('0'), '');
  assert.match(await cli('1', '16M'), /drops: 2/);
  assert.equal(signals.length, 0);
  assert.equal(await cli('1'), '');
  assert.equal(signals.length, 6);
  const server = spawn('php', [...args, '-S', '127.0.0.1:19481', probe], { env });
  let diagnostics = '';
  server.stderr.on('data', chunk => diagnostics += chunk);
  try {
    await once(server.stderr, 'data');
    for (const path of ['early', 'error']) {
      const response = await fetch('http://127.0.0.1:19481/?' + path, {
        headers: { cookie: 'private=cookie-canary', baggage: 'a=baggage-canary',
          traceparent: '00-' + 'a'.repeat(32) + '-' + 'b'.repeat(16) + '-01' },
      });
      assert.equal(response.status, path === 'early' ? 200 : 500);
      assert.equal(await response.text(), '');
    }
  } finally {
    server.kill();
    await once(server, 'close');
  }
  assert.doesNotMatch(diagnostics, /canary|Local telemetry drops/);
  for (const [command, code] of [['-V', 0], ['missing:telemetry-probe', 1]]) {
    writeFileSync(state + '.errors', '0\n');
    const task = spawn('php', [...args, 'symfony', command], { env });
    assert.equal((await once(task, 'close'))[0], code);
  }
  const cases = [
    ['cli', 'completed'], ['cli', 'completed'],
    ['widget', 'completed'], ['widget', 'error'],
    ['cli', 'completed'], ['cli', 'error'],
  ];
  assert.equal(signals.length, cases.length * 3);
  assert.doesNotMatch(JSON.stringify(signals), /canary|aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/);
  const ids = new Set();
  for (const [entry, outcome] of cases) {
    const group = signals.splice(0, 3);
    assert.deepEqual(group.map(([path]) => path), ['/v1/traces', '/v1/logs', '/v1/metrics']);
    const [traces, logs, metrics] = group.map(([, data]) => Object.values(data)[0][0]);
    for (const signal of [traces, logs, metrics]) {
      assert.deepEqual(signal.resource.attributes, [{key: 'service.name', value: {stringValue: 'policat'}}]);
    }
    const span = traces.scopeSpans[0].spans[0];
    const log = logs.scopeLogs[0].logRecords[0];
    const metric = metrics.scopeMetrics[0].metrics.find(item => item.name === 'policat.executions');
    const duration = metrics.scopeMetrics[0].metrics.find(item => item.name === 'policat.duration');
    assert.equal(duration.unit, 'ms');
    const [point] = duration.histogram.dataPoints;
    assert.equal(point.count, '1');
    assert.equal(duration.histogram.aggregationTemporality, 1);
    assert.equal(metric.sum.aggregationTemporality, 1);
    assert.equal(metric.sum.isMonotonic, true);
    assert.deepEqual(point.explicitBounds, [1, 5, 10, 25, 50, 75, 100, 150, 200, 250, 350, 500, 750, 1000, 2000, 5000, 10000]);
    const bucket = point.explicitBounds.filter(limit => point.sum > limit).length;
    assert.deepEqual(point.bucketCounts, Array.from({length: 18}, (_, i) => i === bucket ? '1' : '0'));
    assert.equal(point.min, point.sum);
    assert.equal(point.max, point.sum);
    assert.equal(point.startTimeUnixNano, span.startTimeUnixNano);
    assert.equal(point.timeUnixNano, span.endTimeUnixNano);
    assert.equal(span.name, 'policat.execution');
    assert.equal(log.body.stringValue, span.name);
    assert.equal(log.traceId, span.traceId);
    assert.equal(log.spanId, span.spanId);
    assert.match(span.traceId, /^[0-9a-f]{32}$/);
    ids.add(span.traceId);
    assert.equal(metric.name, 'policat.executions');
    assert.equal(metric.unit, '1');
    assert.equal(metric.sum.dataPoints[0].asInt, '1');
    for (const item of [span, log, metric.sum.dataPoints[0]]) {
      assert.deepEqual(Object.fromEntries(item.attributes.map(a => [a.key, a.value.stringValue])),
        {entry, outcome, operation: entry});
    }
  }
  assert.equal(ids.size, cases.length);
  env.POLICAT_TRACES_PER_MINUTE = '1';
  writeFileSync(state, '0\n');
  await Promise.all(Array.from({length: 5}, () => cli('1')));
  assert.equal(signals.filter(([path]) => path === '/v1/traces').length, 1);
  assert.equal(signals.filter(([path]) => path === '/v1/metrics').length, 10);
  signals.length = 0;
  env.POLICAT_TRACES_PER_MINUTE = '0';
  assert.equal(await cli('1'), '');
  assert.deepEqual(signals.map(([path]) => path), ['/v1/metrics', '/v1/metrics']);
  assert.doesNotMatch(JSON.stringify(signals), /traceId|spanId/);
  signals.length = 0;
  const denied = spawn('php', [...args, '-S', '127.0.0.1:19481', probe], {
    env: {...env, POLICAT_TRACES_PER_MINUTE: '60', POLICAT_TRACE_STATE: state + '.absent'},
  });
  try {
    await once(denied.stderr, 'data');
    const forged = '00-' + 'a'.repeat(32) + '-' + 'b'.repeat(16) + '-01';
    for (const traceparent of [forged, forged, 'invalid']) {
      const response = await fetch('http://127.0.0.1:19481/?error', {
        headers: {traceparent, baggage: 'a=baggage-canary'},
      });
      assert.equal(response.status, 500);
      await response.text();
    }
  } finally {
    denied.kill();
    await once(denied, 'close');
  }
  assert.equal(signals.filter(([path]) => path === '/v1/metrics').length, 3);
  assert.equal(signals.filter(([path]) => path === '/v1/logs').length, 0);
  assert.equal(JSON.stringify(signals).match(/policat.logs.suppressed/g).length, 3);
  assert.doesNotMatch(JSON.stringify(signals), /traceId|spanId|canary/);
  signals.length = 0;
  env.POLICAT_TRACES_PER_MINUTE = '600000';
  reject = true;
  assert.match(await cli('1'), /^(Local telemetry drops: 3\r?\n){2}$/);
  assert.equal(signals.length, 6);
  assert.doesNotMatch(JSON.stringify(signals.filter(([path]) => path === '/v1/logs')), /traceId|spanId/);
  reject = false;
  stall = true;
  const start = performance.now();
  assert.match(await cli('1'), /drops: 3/);
  assert.ok(performance.now() - start < 1500);
  assert.equal(signals.length, 8);
  assert.equal(waits.length, 2);
  assert.ok(waits.every(ms => ms < 225));
  const slow = spawn('php', [...args, '-S', '127.0.0.1:19481', probe], { env });
  let errors = '';
  slow.stderr.on('data', chunk => errors += chunk);
  try {
    await once(slow.stderr, 'data');
    const response = await fetch('http://127.0.0.1:19481/', {signal: AbortSignal.timeout(2000)});
    assert.equal(response.status, 200);
    assert.equal(await response.text(), 'ok');
  } finally {
    slow.kill();
    await once(slow, 'close');
  }
  assert.match(errors, /Local telemetry drops: 3/);
  assert.doesNotMatch(errors, /canary/);
} finally {
  receiver.close();
  receiver.closeAllConnections();
}
assert.match(await cli('1'), /drops: 3/);
unlinkSync(state);
unlinkSync(state + '.errors');
rmdirSync(dir);
console.log('Local OTLP lifecycle checks passed');
