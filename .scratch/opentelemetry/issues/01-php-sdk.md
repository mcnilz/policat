# 01: Integrate the PHP SDK safely

**What to build:** Connect both Symfony 1 applications and CLI tasks to the official OpenTelemetry PHP SDK with minimal lifecycle hooks. Follow the [epic constraints](../spec.md#implementation-decisions).

**Blocked by:** None

**Status:** ready-for-agent

- [x] Verify a reproducible PHP 8.5 install, lockfile, platform checks, audit and notices. With collection off by default, boot both apps and run the worker without a receiver, network attempts or shared sampling state.
- [x] With explicit local configuration, capture a trace, structured log and metric over OTLP from HTTP and CLI. Exercise success, early return, exception and consecutive jobs. Check flush deadlines and no context carry-over.
- [x] Define an allowlist for names, attributes, units and finite label values before export. Test the spec’s privacy rules at the receiver including resource attributes, SDK diagnostics and exception paths.
- [x] Set and test finite time, memory, batch, retry and span limits. A missing or stalled receiver cannot change a response, transaction or task outcome. Expose drops without recursive logging.

## Comments

28 December 2026 · Partial implementation. The PHP 8.5 image validated, installed the lock and passed platform checks. The unchanged audit gate then failed on three advisories for the existing email validator 3.2.6 (PKSA-q5t3-8g8c-p7t9, PKSA-vkg8-98zx-4wms, PKSA-drj8-zmg7-q2hs). Composer found no safe release in Swiftmailer's supported ranges even when resolving both framework and mailer together. The HTML5 parser update to 2.14.0 cleared a separate advisory. Keep this issue open pending a compatible mail dependency fix and full application checks.

Run `node test/telemetry/check.mjs` from the repository root with installed Composer dependencies, PHP 8.5 with cURL, Node 22+ and free loopback ports 4318 and 19481. The test starts its own synthetic HTTP handler and receiver. It checks consecutive jobs, Symfony version and missing task shutdown, early return, caught exception with HTTP 500, context isolation, resource and attribute canaries, low memory, rejecting, stalled and absent receivers. This does not verify the real FPM apps, database transactions or mail worker.

Leave `POLICAT_OTLP_LOCAL_PROBE` unset outside isolated tests. Setting it to `1` sends one root span and one log named `policat.execution` plus a delta counter `policat.executions` (unit `1`) to OTLP/HTTP JSON on loopback only. The only resource is `service.name=policat`. Labels are `entry` (frontend, widget, cli) and `outcome` (completed, error). Error covers HTTP 5xx, fatal PHP errors and the caught exception or nonzero status from the locked Symfony CLI runner. Direct exits inside a task can bypass that status. There is no production sampling or per-message worker instrumentation yet.

Each export uses three synchronous single-item sends at most, no retries, 16 KiB per payload, 1 KiB response body and a shared 150 ms network budget. PHP startup, serialization and shutdown can add time. Skip export below 16 MiB free PHP memory. Numeric drop diagnostics are local and best effort. SDK and OTLP exporter are Apache-2.0 packages from the OpenTelemetry PHP contributors. Keep installed license and notice files with distributions and see the lock for transitive licenses.

## Resolution

28 December 2026 · The [approved local audit exception](../../operational-readiness/issues/01-mail-validator.md) permits isolated tests only. Three disposable PHP 8.5 builds installed the lock, checked the platform and ran the audit. The unrestricted audit still blocks release. The signing scenario passed off, with `-Telemetry probe` and with `-Telemetry unavailable`. Each processed one pending signing via the actual worker and Mailpit and reached one verified signing and public count one. The receiver counted 19 frontend, 44 widget and two CLI executions for each signal. No raw receiver data persisted. These are functional controls, not overhead measurements.

`node test/telemetry/check.mjs` also passed a stalled HTTP receiver with unchanged status and body and bounded CLI waits. Run `php test/telemetry/audit.php` for negative exception tests. The local probe is synthetic only. Production admission and suppression are separate tickets.
