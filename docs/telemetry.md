# Local OpenTelemetry checks

Use a disposable project, synthetic data and Mailpit only. Run the [local setup](local-development.md) first to generate secrets and assets. Stop the base project to free its ports. Never deploy the local PHP image. The [validator exception](../.scratch/operational-readiness/issues/01-mail-validator.md) is a release blocker.

## Start and verify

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

Collection is off by default. The overlay opts in via `POLICAT_OTLP_LOCAL_PROBE=1`. Set `POLICAT_TRACES_PER_MINUTE` before starting Compose (local default 12). Use a decimal integer without padding, up to ten digits. Zero, absent or invalid values in PHP deny new traces. Metrics and logs remain independent. No caller-supplied propagation is accepted.

For a single Linux host, provision one private regular file containing zero and a newline on a local filesystem. Set `POLICAT_TRACE_STATE` to that same file and the same rate in both pools and CLI jobs. Use a single shared mount across containers. Never rotate, replace or reset the file while workers run. The disposable overlay seeds it once per PHP container. Production must keep it across worker replacements. The monotonic clock is host-specific. After a host reboot, stop workers, wait a full minute and reinitialize before enabling. Do not enable tracing across multiple hosts with this coordinator.

One nonblocking file lock and one bounded read check the previous admission. Only a grant writes a timestamp. Contention, malformed state and missing storage deny admission. There is no catch-up after idle time. Use local storage only because filesystem I/O itself has no hard deadline. Run `php test/telemetry/budget.php` and `node test/telemetry/check.mjs` to exercise pacing, drop counts and context isolation.

## Signing dashboard

Open [Signing](http://127.0.0.1:13000/d/policat-signing). Filter by operation and outcome. Durations cover PHP execution up to export. The dashboard uses five-minute counter rates. Missing series or fewer than two observations can leave gaps. Cumulative sample counts reset with the Collector or stale stream eviction. Quantiles interpolate within explicit millisecond buckets at 1, 5, 10, 25, 50, 75, 100, 150, 200, 250, 350, 500, 750, 1000, 2000, 5000 and 10000. Values above the last finite bound cannot be resolved.

Expand an error log with a trace ID to follow its Tempo link. Use the trace's logs link to return to Loki. Each admitted trace gets a log. The link is included only after a successful Collector response. A downstream failure can still lose the trace. Unrecorded technical and validation errors share one additional log per second via a second file with the same initialization and permissions, suffixed `.errors`. Other unrecorded executions increment the suppression counter without logging. Validation failures including replays use `invalid`. Unchanged submissions use `duplicate`. The client receives no diagnostic labels.

On a fresh disposable stack without schema or other traffic, run `node test/telemetry/dashboard.mjs policat-otel-check` once for synthetic error and duration checks. Run `node test/telemetry/fpm.mjs policat-otel-check` to exercise controlled HTTP failures on both apps across a graceful FPM reload. Repeat the latter after setting `$env:POLICAT_TRACES_PER_MINUTE='0'` and running `docker @stack up -d --wait`. Clear the variable after testing. The browser checks use separate projects with `./characterize.ps1 signing -Telemetry zero`, `./characterize.ps1 protection -Telemetry probe` and `./characterize.ps1 concurrency -Telemetry probe`.

## PHP cost probe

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

## Stop and clean up

```powershell
docker @stack stop lgtm
docker @stack up -d --wait lgtm
docker @stack exec -T php php symfony -V
node test/telemetry/grafana.mjs
docker @stack down --volumes
```

The last command deletes the disposable project's database as well. Keep the project name separate from the base installation. Omit the overlay for normal development.
