# Isolated signing measurements

After the [single signing check](jmeter.md), use PowerShell 7 from the repository root. Run the four commands sequentially on an idle Docker host.

```powershell
foreach ($state in 'cold','warm','warm','cold') {
    ./characterize.ps1 -Scenario "jmeter-$state"
    if ($LASTEXITCODE) { throw 'Discard this comparison.' }
}
```

Every invocation rebuilds a disposable schema and uses its own internal network, local mailbox and six English widgets with required verification. PHP has a two-CPU ceiling and 768 MiB, MySQL two CPUs and 1 GiB. Other services share the Docker VM budget. The browser container runs Chromium, Node and JMeter 5.5 with a 64–256 MiB Java heap and 128 MiB metaspace cap. No host ports, stress controllers, provider traffic, historical widget IDs or production targets are involved.

## Fixed work

Each widget gets three distinct supporters in round-robin order. The minimal petition collects full name, email and privacy acknowledgement. Typical adds country and extended adds street, postal code, city and comment. Email action, list action and pledge each have one synthetic target and the typical fields. The list and pledge use local contact IDs. OpenECI requires an external system excluded by [local integration policy](local-integrations.md). This measures first participation through confirmation. Later wave processing and target delivery remain outside the window.

Setup creates and confirms an additional typical supporter. The last of 19 attempts repeats that counted identity. Its ordinary validation rejection must identify prior participation. That response contributes to HTTP throughput and adds no verified signing. The runner checks each widget before load, after submission and after confirmation, expecting totals of 0/1/1, 18/1/1 and 0/19/19 pending/counted/verified. Cache preparation loads every script and page once, then rotates the entire Symfony file tag cache in the disposable PHP container. Cold starts empty. Warm performs two more GET passes and requires files and observed data hits. This tests the initial application cache state only. OPcache, framework configuration, database buffers, OS pages and frontend SQLite remain in place. Varnish and Memcached do not serve this path.

Two threads run a fixed burst of 19 script, page and submission sequences. After a read-only check, the real worker drains the queue to Mailpit. The second two-thread batch follows 18 recipient-matched links. Both batches stop at end of input with a 120 s process timeout each. Errors fail the check and invalidate the run. Rates use the 75 HTTP requests and 18 new verified signings divided by elapsed time from first script start to last confirmation end. This includes inter-batch waits, database check, worker, mailbox polling, JVM transitions and Groovy assertion overhead. HTTP times are JMeter elapsed milliseconds. Queue lag uses POST end to Mailpit creation as a delivery proxy and includes worker scheduling. End-to-end uses POST start to confirmation end. A numeric row index links both batches without storing identities in results. Percentiles use nearest ranks. With 18–19 samples p95 and p99 both equal the maximum.

## Instrumentation and limits

Only measurement scenarios modify the disposable PHP container's configuration. A Doctrine connection profiler times execution, prepare and transaction events. Leading SELECT/SHOW/DESCRIBE and INSERT/UPDATE/DELETE/REPLACE classify reads and writes. Raw PDO calls, frontend SQLite and the CLI worker are outside the HTTP profiles. SQL time includes client and driver overhead. Each FPM request appends one aggregate record under a file lock. The logger counts successful cache gets, misses, deletes, tag writes, tag removals and stale-version detections (G/g/D/P/E/v). Tag writes include initial creation and invalidating updates. They do not prove eviction. Peak memory is the maximum PHP allocator usage reported at shutdown. Event retention, counters and file writes add uncalibrated CPU, memory and latency. Compare only equally instrumented runs.

Linux host measurements bracket the batches and include JVM startup and shutdown. CPU uses non-idle, non-iowait ticks over the first eight fields of /proc/stat. RAM uses MemTotal minus MemAvailable at the end. Disk uses Linux pgpgin/pgpgout KiB deltas, with writeback potentially delayed. These are Docker VM totals including unrelated work, without Windows host telemetry. Generator CPU is the browser cgroup v2 usage delta. Its memory peak covers the whole container lifetime including setup.
