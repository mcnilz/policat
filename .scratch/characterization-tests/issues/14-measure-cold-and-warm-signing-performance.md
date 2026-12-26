# 14: Measure cold and warm signing performance

**What to build:** An operator can reproduce signing-only measurements and distinguish request throughput from completed participation.

**Blocked by:** [13: Restore the JMeter signing workflow](13-restore-the-jmeter-signing-workflow.md)

**Status:** ready-for-agent

- [x] Define fixture distribution, request mix, resource limits, cache preparation, warm-up, concurrency, duration and repeat count. Separate setup from measured traffic and restore equivalent starting states.
- [x] Compare cold and warm runs with minimal, typical and extended forms, duplicates, verification and locally retained action kinds. Verify actual cache state and document exclusions.
- [x] Report requests and completed signings per second, errors, per-operation p50, p95 and p99 latency, queue lag and end-to-end confirmation time. Reconcile attempts, pending, counted and verified outcomes.
- [x] Measure SQL reads, writes, transaction boundaries and SQL time per request, cache hits and invalidations, PHP peak memory, host CPU, RAM and disk I/O.
- [x] Document instrumentation overhead, load generator cost, variability and gaps. Provide a sanitized baseline and repeatable command without imposing historical performance targets.

## Resolution

The [post-review measurements](../../../docs/matched-measurements.md) distinguish tag creation from version advances. A failed warm confirmation batch left two pending and 17 verified including the setup control. The runner reported 17 attempts out of 18 planned and one error before cleanup.

See [measurements and limitations](../../../docs/signing-measurements.md) for reproduction, per-operation results, cache preparation and SQL, memory and host observations. Instrumentation in 4bb0d57 ran on the isolated stack with concurrent unrelated Docker work as a possible source of noise.

Two complete cold and two complete warm runs each reconciled 19 attempts, one expected duplicate rejection, 18 new verifications and 75 successful HTTP samples. Completed participation ranged from 1.38 to 2.67/s cold and 1.86 to 2.07/s warm. Warm script and page requests showed no measured SQL.

Two additional warm attempts failed, one during confirmation and one during submission with HTTP 500. Causes and final partial counts remain open. No performance threshold or product change follows from these observations. A separate network-isolated loopback test with two forced HTTP 500 responses verified the extended failure summary reports six samples and two errors without request details.
