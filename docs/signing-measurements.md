# Isolated signing measurements

Use the [Epic 7 baseline](performance-baseline.md) for current comparisons. The [corrected Epic 2 baseline](matched-measurements.md) includes the same two additional authenticated sessions and export fixtures as the mixed workload. They remain idle during solo batches. The revised Epic 2 runner reported two extra cache counters after G/g/D/P/E/v for new tags and version advances. It also checked durable totals on batch failure. The original measurements below predate these changes.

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

## First observations

The first run used dbe4168 with the instrumentation committed in 4bb0d57. Subsequent completed runs used 4bb0d57 with additional failure diagnostics. Runs followed the order below. Other Docker characterization work shared the host during this series. VM resource counters, scheduling delays and tail times can include that noise. Repeat the series on an idle host before drawing performance conclusions.

| Run | Seconds | HTTP/s | Verified/s | Script ms | Page ms | Submit ms | Confirm ms | Mail lag ms | End-to-end ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Cold 1 | 13.045 | 5.75 | 1.38 | 8/103 | 9/84 | 182/328 | 109/611 | 2831/3809 | 9217/9692 |
| Warm 1 | 8.707 | 8.61 | 2.07 | 6/61 | 5/11 | 122/159 | 30/64 | 2208/2573 | 6241/6696 |
| Warm 2 | 9.685 | 7.74 | 1.86 | 8/71 | 7/9 | 165/200 | 26/79 | 2369/3002 | 7057/7600 |
| Cold 2 | 6.752 | 11.11 | 2.67 | 4/82 | 4/63 | 106/148 | 19/64 | 1779/2247 | 4656/5084 |

Each latency cell shows p50 / shared p95 and p99. For each operation below the SQL columns give per-request means in the order reads, writes, begins, commits, rollbacks and milliseconds. Cache columns give operation totals in G/g/D/P/E/v order. Memory is the maximum across that operation's requests.

| Run | Operation | SQL | Cache | PHP KiB |
| --- | --- | --- | --- | ---: |
| Cold 1 | Script | 1.05/0/0/0/0/2.01 | 27/36/0/62/0/0 | 2447 |
| Cold 1 | Page | 1.89/0/0/0/0/2.48 | 63/30/0/34/0/0 | 3406 |
| Cold 1 | Submit | 6.84/7.74/1.89/1.89/0/43.03 | 267/17/0/5/0/0 | 3616 |
| Cold 1 | Confirm | 5.67/1.5/1.17/1.17/0/131.64 | 356/34/0/24/0/0 | 2377 |
| Warm 1 | Script | 0/0/0/0/0/0 | 19/0/0/0/0/0 | 619 |
| Warm 1 | Page | 0/0/0/0/0/0 | 19/0/0/0/0/0 | 660 |
| Warm 1 | Submit | 6.79/7.74/1.89/1.89/0/19.35 | 265/18/0/5/0/0 | 3616 |
| Warm 1 | Confirm | 5.72/1.5/1.17/1.17/0/9 | 357/34/0/26/0/0 | 2377 |
| Warm 2 | Script | 0/0/0/0/0/0 | 19/0/0/0/0/0 | 619 |
| Warm 2 | Page | 0/0/0/0/0/0 | 19/0/0/0/0/0 | 660 |
| Warm 2 | Submit | 6.79/7.74/1.89/1.89/0/25.72 | 265/18/0/5/0/0 | 3616 |
| Warm 2 | Confirm | 5.72/1.5/1.17/1.17/0/7.89 | 356/35/0/22/0/0 | 2377 |
| Cold 2 | Script | 1/0/0/0/0/1.23 | 27/35/0/60/0/0 | 2456 |
| Cold 2 | Page | 1.95/0/0/0/0/1.84 | 64/30/0/37/0/1 | 3406 |
| Cold 2 | Submit | 6.89/7.74/1.89/1.89/0/16.91 | 267/18/0/7/0/0 | 3616 |
| Cold 2 | Confirm | 5.67/1.5/1.17/1.17/0/6.03 | 357/33/0/24/0/0 | 2377 |

| Run | VM CPU % | Used MiB of 16000 | Disk in/out KiB | Generator CPU s | Generator peak MiB |
| --- | ---: | ---: | ---: | ---: | ---: |
| Cold 1 | 19.78 | 2849.81 | 1672/575884 | 34.15 | 396.09 |
| Warm 1 | 18.43 | 1700.29 | 16/40116 | 26.41 | 400.55 |
| Warm 2 | 23.19 | 2740.33 | 32/111840 | 28.01 | 398.42 |
| Cold 2 | 14.39 | 2226.81 | 0/26912 | 20.05 | 399.85 |

The four complete runs each had 75 successful HTTP samples, one expected duplicate rejection and 18 new verified signings. The three database snapshots matched the expected totals in every complete run. Cold began with zero files and zero warm-up hits. Warm began with 80 files and 78 hits in both runs and avoided measured SQL on all script and page requests. The two cold throughput observations span both warm observations. Neither a speedup nor a capacity estimate follows from these short bursts.

Two additional warm attempts failed, each before its corresponding successful repeat. The first reached 18 pending and one counted before a failed confirmation sample. Its HTTP status was unavailable. The second stopped on a submission HTTP 500. These are unresolved failures. The previous runner stopped reporting at the first error, so the exact failed-batch totals and final durable effects are unknown. Neither contributes to the timing tables. The current runner reports captured sample and error counts for a failed batch with readable JMeter results. A process timeout or unusable result file can still prevent collection.
