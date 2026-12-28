import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { dirname, join } from 'node:path';

const args = process.platform === 'win32'
  ? ['-d', 'extension_dir=' + join(dirname(execFileSync('php', ['-r', 'echo PHP_BINARY;']).toString()), 'ext'), '-d', 'extension=curl']
  : [];
const probe = 'test/telemetry/probe.php';
const env = {
  ...process.env,
  POLICAT_OTLP_LOCAL_PROBE: '1',
  OTEL_RESOURCE_ATTRIBUTES: 'private=resource-canary',
  OTEL_SERVICE_NAME: 'service-canary',
  OTEL_PHP_AUTOLOAD_ENABLED: 'true',
};

const signals = [];
let stall = false;
const receiver = createServer(async (req, res) => {
  let payload = '';
  for await (const chunk of req) payload += chunk;
  signals.push([req.url, JSON.parse(payload)]);
  if (!stall) res.end('{}');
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
  assert.match(await cli('1', '16M'), /drops: 3/);
  assert.equal(signals.length, 0);
  assert.equal(await cli('1'), '');
  assert.equal(signals.length, 6);
  const server = spawn('php', [...args, '-S', '127.0.0.1:19481', probe], { env });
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
  }
  assert.equal(signals.length, 12);
  assert.doesNotMatch(JSON.stringify(signals), /canary|aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/);
  const ids = new Set();
  for (let i = 0; i < signals.length; i += 3) {
    const group = signals.slice(i, i + 3);
    assert.deepEqual(group.map(([path]) => path), ['/v1/traces', '/v1/logs', '/v1/metrics']);
    const [traces, logs, metrics] = group.map(([, data]) => Object.values(data)[0][0]);
    for (const signal of [traces, logs, metrics]) {
      assert.deepEqual(signal.resource.attributes, [{key: 'service.name', value: {stringValue: 'policat'}}]);
    }
    const span = traces.scopeSpans[0].spans[0];
    const log = logs.scopeLogs[0].logRecords[0];
    const metric = metrics.scopeMetrics[0].metrics[0];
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
        {entry: i < 6 ? 'cli' : 'widget', outcome: i === 9 ? 'error' : 'completed'});
    }
  }
  assert.equal(ids.size, 4);
  const task = spawn('php', [...args, 'symfony', '-V'], { env });
  assert.equal((await once(task, 'close'))[0], 0);
  assert.equal(signals.length, 15);
  stall = true;
  const start = performance.now();
  assert.match(await cli('1'), /drops: 3/);
  assert.ok(performance.now() - start < 1500);
  assert.equal(signals.length, 17);
} finally {
  receiver.close();
  receiver.closeAllConnections();
}
assert.match(await cli('1'), /drops: 3/);
console.log('Local OTLP lifecycle checks passed');
