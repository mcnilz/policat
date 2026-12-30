# Local OpenTelemetry checks

`./dev.ps1 start` enables collection for local development. Open [Grafana](http://127.0.0.1:13000/) after startup. Use `./dev.ps1 start -NoTelemetry` for an uninstrumented session. See the [measured costs and unresolved overhead](telemetry-measurements.md). For the disposable load harness, `-Telemetry probe` uses a high-rate test receiver and `-Telemetry stack` runs the private LGTM stack at twelve traces per minute without publishing any host ports.

Use a disposable project, synthetic data and Mailpit only. Run the [local setup](local-development.md) first to generate secrets and assets. Stop the base project to free its ports. Never deploy the local PHP image. The [validator exception](../.scratch/operational-readiness/issues/01-mail-validator.md) is a release blocker.

## Start and verify

The following checks use a separate disposable project. For everyday use, follow [local development](local-development.md#local-services-and-credentials).

From the repository root in PowerShell, choose a new project name and keep it for cleanup.

```powershell
$stack = 'compose','-p','policat-otel-check','-f','docker-compose.yml','-f','compose.telemetry.yaml'
docker @stack up -d --wait --build
docker @stack ps
docker @stack exec -T php php symfony -V
node test/telemetry/grafana.mjs
```

Open [Grafana](http://127.0.0.1:13000) as an anonymous viewer. The check queries the provisioned Loki, Tempo and Prometheus data sources through Grafana. A fresh stack has an empty database. The CLI probe requires no schema. Use the separate disposable characterization workflow for signing.

The [LGTM 0.44.0 bundle](https://github.com/grafana/docker-otel-lgtm/releases/tag/v0.44.0) pins Collector 0.167.0, Grafana 13.4.0, Loki 3.7.11, Tempo 3.1.2, Prometheus 3.17.0 and Pyroscope 2.5.1 together by digest. No profiles are ingested. PHP and LGTM share the internal network namespace. The Collector accepts OTLP/HTTP JSON on loopback only. Only Nginx publishes the Grafana UI on host loopback. No application service waits for LGTM. Keep the stack on a trusted workstation.

The bundle is limited to two CPUs and 2 GiB including a 512 MiB temporary /data filesystem. Stop or recreate LGTM to discard the signals. Prometheus also has a two-hour retention target. A full filesystem can lose signals earlier. The Collector keeps at most 2,048 delta streams for 15 minutes of inactivity. Restarting it resets cumulative totals.

## Admission

The local Collector sends metric requests through one batch worker before assigning timestamps. It flushes immediately. The Collector treats each delta as an event at receipt, using a one-nanosecond interval for accumulation. Execution duration is measured by PHP. Log and trace timestamps remain unchanged. Prometheus scrapes cumulative counters and histograms on private loopback once per second. Bursts within a scrape period are combined. Rates need a prior scrape and may miss the first burst. Restarting before a scrape can lose the final increment. For an isolated ordering check run `node test/telemetry/order.mjs policat-otel-check` once on a fresh stack.

The exporter uses a shared 150 ms deadline across serialization and network calls, a 16 KiB limit per signal and no retries. A slow startup can exhaust the deadline before the last signal. Check for `Local telemetry drops` in restricted diagnostics and use the readiness and data source checks above. A successful response only confirms local acceptance. Reconcile business results with durable records and Mailpit.

The base Compose file and characterization harness leave collection off. The development launcher adds the overlay, which opts in via `POLICAT_OTLP_LOCAL_PROBE=1`. Set `POLICAT_TRACES_PER_MINUTE` before starting Compose (local default 12). Use a decimal integer without padding, up to ten digits. Zero, absent or invalid values in PHP deny new traces. Metrics and logs remain independent. No caller-supplied propagation is accepted.

For a single Linux host, provision one private regular file containing zero and a newline on a local filesystem. Set `POLICAT_TRACE_STATE` to that same file and the same rate in both pools and CLI jobs. Use a single shared mount across containers. Never rotate, replace or reset the file while workers run. The disposable overlay seeds it once per PHP container. Production must keep it across worker replacements. The monotonic clock is host-specific. After a host reboot, stop workers, wait a full minute and reinitialize before enabling. Do not enable tracing across multiple hosts with this coordinator.

Local development keeps both pacing files on the private 1 MiB tmpfs at `/run/policat` alongside generated configuration. A PHP container restart discards the timestamps and can grant a new trace earlier than the previous interval allowed. This reset is accepted for local development only. FPM worker replacement within the container keeps the timestamps.

30 December 2026 · A controlled-clock Linux probe alternated between the normal container layer and a dedicated 1 MiB tmpfs. For 21,600 denials per filesystem, median / p95 decision time was 4.7 / 6.8 µs on the normal layer and 3.5 / 5.1 µs on tmpfs. For 2,400 grants each it was 6.6 / 11.2 µs and 4.4 / 6.8 µs. A separate 5,000-iteration comparison measured medians of 6.3 µs for a denied file decision, 97 µs for a Memcached get and 122 µs for a rejected add in the internal Docker network. Those cache operations alone do not enforce the same pacing guarantee. The PHP image lacks sysvsem. A semaphore would also need shared timestamp storage. Choose tmpfs for a read-only application root and disposable state. The measured time saving alone is small.

One nonblocking file lock and one bounded read check the previous admission. Only a grant writes a timestamp. Contention, malformed state and missing storage deny admission. There is no catch-up after idle time. Use local storage only because filesystem I/O itself has no hard deadline. Run `php test/telemetry/budget.php` and `node test/telemetry/check.mjs` to exercise pacing, drop counts and context isolation.

## Signing dashboard

Open [Signing](http://127.0.0.1:13000/d/policat-signing). Filter by operation and outcome. Durations cover PHP execution up to export. The dashboard uses five-minute counter rates. Missing series or fewer than two observations can leave gaps. Cumulative sample counts reset with the Collector or stale stream eviction. Quantiles interpolate within explicit millisecond buckets at 1, 5, 10, 25, 50, 75, 100, 150, 200, 250, 350, 500, 750, 1000, 2000, 5000 and 10000. Values above the last finite bound cannot be resolved.

Expand an error log with a trace ID to follow its Tempo link. Use the trace's logs link to return to Loki. Each admitted trace gets a log. The link is included only after a successful Collector response. A downstream failure can still lose the trace. Unrecorded technical and validation errors share one additional log per second via a second file with the same initialization and permissions, suffixed `.errors`. Other unrecorded executions increment the suppression counter without logging. Validation failures including replays use `invalid`. Unchanged submissions use `duplicate`. The client receives no diagnostic labels.

On a fresh disposable stack without schema or other traffic, run `node test/telemetry/dashboard.mjs policat-otel-check` once for synthetic error and duration checks. Run `node test/telemetry/fpm.mjs policat-otel-check` to exercise controlled HTTP failures on both apps across a graceful FPM reload. Repeat the latter after setting `$env:POLICAT_TRACES_PER_MINUTE='0'` and running `docker @stack up -d --wait`. Clear the variable after testing. The browser checks use separate projects with `./characterize.ps1 signing -Telemetry zero`, `./characterize.ps1 protection -Telemetry probe` and `./characterize.ps1 concurrency -Telemetry probe`.

## PHP cost probe

The [current measurements](telemetry-measurements.md#per-request-cpu-cost) separate PHP application work from shutdown. PHP sends one batch of SDK metric data points per execution through the official OTLP exporter. Each request already has its client totals and a single duration observation. Building another meter provider, instruments and reader for each FPM request repeated that aggregation. The [batch builder](../lib/telemetry/ExecutionMetrics.php) uses the execution interval, inclusive histogram upper bounds and monotonic delta sums. Queue observations remain gauges. The SDK still handles traces, logs and serialization. The [loopback checks](../test/telemetry/check.mjs) compare histogram values, buckets and timestamps with the corresponding execution span.

### Earlier measurements with the meter provider

Run `docker compose -p policat-otel-cost -f test/telemetry/bench.yaml up -d --wait`, then `docker compose -p policat-otel-cost -f test/telemetry/bench.yaml exec -T php php /bench/fpm-cost.php` and `docker compose -p policat-otel-cost -f test/telemetry/bench.yaml down`. Select the PHP image with `POLICAT_BENCH_IMAGE`. For repeated operations within one process run `php /bench/cost.php` in a separate network-disabled container with the same mounts, without another receiver. Use the same source revision for both images.

28 December 2026 · PHP 8.5 FPM with OPcache, 10 warmups then 100 sequential requests per mode. Local HTTP sink in an isolated network namespace. The optional build adds native protobuf 5.37.1 (BSD-3-Clause). Comparison used the same application source and PHP image with and without that extension.

| Mode | PHP CPU p50/p95 ms | Native extension CPU p50/p95 ms | Extra PHP peak KiB, PHP / native |
|---|---:|---:|---:|
| Off | 0.004 / 0.006 | 0.004 / 0.006 | 2.7 / 2.7 |
| Zero | 4.51 / 5.39 | 1.66 / 2.00 | 400 / 45 |
| Denied | 4.30 / 5.35 | 1.48 / 1.71 | 400 / 45 |
| Recorded | 8.75 / 12.36 | 3.17 / 4.07 | 575 / 61 |

These are synthetic start-to-finish hooks after bootstrap. They exclude application work, request teardown, receiver CPU, native allocations outside PHP's allocator and storage. The off path includes measurement overhead. Median and p95 cyclic GC runs were zero. An earlier run during parallel builds had higher PHP medians (8.89 ms at zero and 15.22 ms recorded). Do not infer signing overhead from these results.

In the repeated CLI probe, rebuilding providers produced six cycle collections in 500 unsampled iterations and four with traces. Reusing the SDK instruments and resetting transport state per execution reduced both to zero, with about 19–21 KiB additional peak after warmup and no measurable end growth at the reported precision. CPU remained around 1–2 ms per execution with the PHP serializer. No manual garbage collection. PHP userland objects are request-local in FPM. These numbers predate data-access instrumentation.

With the additional client hooks installed, a repeat with no client calls measured 0.004 / 1.58 / 1.54 / 3.21 ms median CPU and 2.7 / 87 / 87 / 104 KiB peak respectively. Cyclic GC p95 stayed at zero. Another run reached 2.46 ms at zero and 6.52 ms recorded. Hook registration and serialization still cost CPU even if no cycles need collecting. One Windows loopback check dropped a signal under concurrent test load and passed on repeat. The cause was not isolated.

## Database and cache

The optional image installs the OpenTelemetry instrumentation extension 1.5.0. Without it, client hooks are absent. The Clients dashboard compares request tails and dashboard traffic with client activity. Metrics aggregate elapsed time and calls even without trace admission. Only recorded paths retain up to 18 database and cache calls and up to 24 calls overall, leaving room for mail. Check `policat.omitted` on the execution span before interpreting a partial trace. Children share the execution parent. No arguments, SQL, keys, payloads or exceptions are exported.

MySQL measurements cover PDO statement execution, direct query and exec and transaction boundaries. They exclude preparation and SQLite. A Doctrine profiler includes preparation and misses direct PDO work. Server summaries include other connections and exclude client waits. Never attach these summaries to individual requests. A decrease in any observed counter or unavailable data invalidates the interval. A reset followed by enough new work can escape detection. Run `node test/telemetry/statement-window.cjs` to check interval arithmetic. The column grant exists only in disposable load tests.

The local tagged file cache reports reads, removals and tag writes. Writes do not prove invalidation. The independent load logger checks for version changes. Memcached uses the driver's result code to distinguish a miss, a conflict, a successful delete or flush and an error. Reproduce the isolated client control with a running test stack:

```powershell
docker @stack run --rm --no-deps -v "${PWD}/test/characterization:/checks:ro" php sh -ec 'php /probe/configure.php; echo 0 >/run/policat/trace-budget; php -S 127.0.0.1:4318 /checks/telemetry.php >/dev/null 2>&1 & sleep 1; php /checks/telemetry-clients.php; php /checks/telemetry.php clients'
```

In two diagnostic mixed runs all 19 submits and 18 confirmations overlapped both competing operations. Cold / warm MySQL summaries were 9,756 / 10,565 statements in 8,334 / 3,728 ms of server work. Submit PDO calls were 487 / 488 in 1,036 / 514 ms. Doctrine measured 13 / 13.05 reads, 7.74 writes and one transaction per submit in 53.23 / 26.6 ms on average. Search had 36 PDO calls versus 35 Doctrine reads per request in both runs. Earlier client counts included the SQLite cache and are discarded. These runs overlapped other tests and are unsuitable for overhead estimates.

## Mail

In a disposable initialized project poll `php symfony policat:send-emails --status` every minute independently of the sender. This adds one aggregate query while collection is enabled. No scheduler is installed. The Delivery dashboard hides depth, age and uncertainty after 120 seconds without a fresh observation. Check observation age before interpreting a gap. New messages age from creation, retries from eligibility. Future retries and NULL schedules are excluded from due depth. A crash after SMTP acceptance can leave an uncertain row even without a send event. Reconcile with Mailpit before intervening.

Compare enqueue, claim and send rates with temporary, permanent, exhausted, uncertain and cancelled outcomes. Enqueue measures a save attempt that returned normally, not an outer transaction commit. Events are exported on execution completion. A killed worker can lose its final batch. Correlate separate worker and request traces by time only. Carrying context across retries would require durable diagnostic metadata and retention rules on the spool.

Run `node test/telemetry/services.mjs policat-otel-check` on the disposable stack for synthetic panel checks and `./characterize.ps1 mail-recovery -Telemetry probe` separately for the worker and Mailpit checks.

## Stop and clean up

```powershell
docker @stack stop lgtm
docker @stack up -d --wait lgtm
docker @stack exec -T php php symfony -V
node test/telemetry/grafana.mjs
docker @stack down --volumes
```

The last command deletes the disposable project's database as well. Keep the project name separate from the base installation. Run `./dev.ps1 start` to return to the normal local project.
