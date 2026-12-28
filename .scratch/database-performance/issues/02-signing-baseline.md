# 02: Establish a repeatable signing baseline

**What to build:** Give operators a repeatable comparison of signing alone and during simultaneous filtered search and CSV export, from widget load through verified participation.

**Blocked by:** 01: Diagnose intermittent HTTP 500 responses during signing and confirmation

**Status:** ready-for-agent

- [x] Run the JMeter smoke check and repeat all four cold and warm profiles on a clean PHP 8.5 and MySQL installation. Record the revision, synthetic data volume and distribution, machine limits, concurrency, duration, instrumentation and cache configuration. Verify starting cache state and overlap with both competing operations during submission and confirmation separately.
- [x] Exercise minimal, typical and extended petitions, email actions, email to lists and pledges. For 18 new signings and a confirmed duplicate, verify 18 pending before confirmation. After confirmation expect none pending and 19 counted and verified including the setup control. Reconcile per-widget results, queue, Mailpit deliveries and public counts. Check filtered results and CSV contents.
- [x] Report sample sizes, requests and completed signings per second, per-operation p50/p95/p99, errors, queue lag and end-to-end time. Record SQL reads, writes, transaction boundaries and time per request, cache hits, misses and invalidations, PHP peak memory, CPU, RAM, disk I/O and storage. Identify unavailable metrics, measurement boundaries and generator overhead.
- [x] Keep failed and skipped attempts with their durable effects and exclude compromised runs from timing comparisons. Use isolated synthetic traffic and local mail only. Verify stress controllers remain inaccessible and stress codes absent. Keep raw captures private and publish sanitized results.
- [x] Document how to repeat paired runs under identical conditions without unrelated workloads. For each experiment declare the expected benefit, acceptable costs and rollback before changing one variable. Compare variability, correctness, tail latency, writes, storage and resource use. Retain the baseline if results regress or gains are inconclusive.

## Resolution

The [paired baseline](../../../docs/performance-baseline.md) records the smoke check, eight clean runs, 600 successful timed requests, overlap, durable results, measurement limits and decision rules. All 144 new participations completed. No run needed exclusion.
