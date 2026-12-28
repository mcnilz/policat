// Invoke only in the isolated local stack. The database fixture is connection-local.
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import {setTimeout as sleep} from 'node:timers/promises';
import {get, prom} from './query.mjs';

const project = process.argv[2];
if (!/^policat-otel-[a-z0-9-]+$/.test(project)) throw new Error('Expected disposable telemetry project');
function sample(backlog) {
  execFileSync('docker', ['compose', '-p', project, '-f', 'docker-compose.yml', '-f', 'compose.telemetry.yaml',
    'exec', '-T', 'php', 'php', '-r', `require "config/ProjectConfiguration.class.php";
    $db = new PDO("mysql:host=mysql;dbname=policat", "policat", trim(file_get_contents("/run/secrets/password")));
    $db->exec("CREATE TEMPORARY TABLE mail_message (due_at BIGINT, created_at DATETIME, outcome VARCHAR(16))");
    $db->exec("INSERT INTO mail_message VALUES (UNIX_TIMESTAMP()+60, UTC_TIMESTAMP(), 'temporary'),(NULL, UTC_TIMESTAMP(), 'uncertain')");
    if (${backlog}) $db->exec("INSERT INTO mail_message VALUES (0,UTC_TIMESTAMP()-INTERVAL 30 SECOND,'ready'),(UNIX_TIMESTAMP()-10,UTC_TIMESTAMP(),'temporary')");
    for ($i=0; $i<3; $i++) {
      Telemetry::start("cli");
      Telemetry::queueStatus($db);
      $cache = new Memcached();
      $cache->addServer("memcached", 11211);
      $cache->get("cache-canary");
      foreach (["enqueue", "claim", "send", "temporary", "permanent", "exhausted", "cancel", "uncertain"] as $event) {
        Telemetry::mail($event, hrtime(true));
      }
      Telemetry::finish();
      usleep(100000);
    }`], {timeout: 15000});
}
const dashboard = async name => (await get('dashboards/uid/policat-' + name)).dashboard.panels;
const mail = await dashboard('mail');
const clients = await dashboard('clients');
const values = async panel => (await prom(panel.targets[0].expr)).map(s => Number(s.value[1]));
sample(true);
await sleep(2500);
assert.deepEqual(await values(mail[0]), [2]);
assert.ok((await values(mail[1]))[0] >= 30);
assert.deepEqual(await values(mail[6]), [1]);
for (const index of [0, 1, 6]) {
  const stale = mail[index].targets[0].expr.replace('time()', '(time() + 121)');
  assert.deepEqual(await prom(stale), []);
}
sample(false);
await sleep(2500);
assert.deepEqual(await values(mail[0]), [0]);
assert.deepEqual(await values(mail[1]), [0]);
for (const panel of [mail[2], mail[3], mail[4], mail[5], clients[2], clients[3], clients[4]]) {
  assert.ok((await values(panel)).some(n => n > 0), panel.title);
}
const failures = await prom(mail[3].targets[0].expr);
assert.deepEqual(failures.filter(row => Number(row.value[1]) > 0).map(row => row.metric.result).sort(),
  ['cancel', 'exhausted', 'permanent', 'temporary', 'uncertain']);
console.log('Client and delivery panels verified');
