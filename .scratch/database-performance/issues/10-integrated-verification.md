# 10: Verify the combined database and performance results

**What to build:** Give maintainers a reproducible account of how the retained changes work together and which trade-offs remain for operators.

**Blocked by:** 03: Verify widget caching across action edits, 04: Verify public and 24-hour signing counts, 05: Verify filtered search during signing bursts, 06: Verify downloads during concurrent signing, 07: Verify confirmation mail and pending jobs under backlog, 08: Evaluate PHP-SPX for local profiling, 09: Evaluate Reli for self-hosted production diagnostics

**Status:** ready-for-agent

- [x] Repeat the smoke check and all four profiles against the baseline from 02 with the same limits and fixtures. Verify overlap, report variation and compare correctness, throughput, tail latency, errors, SQL, cache behavior, counter freshness, queue lag and resource costs.
- [x] Reconcile the investigation from 01 with all subsequent failures and successful controls. Recheck affected concurrency, verification, search, download, withdrawal, isolation and maintenance scenarios together. Record unresolved causes and next diagnostic steps.
- [x] For any schema change, verify the Doctrine schema and generated output, fresh installation, forward migration from the baseline and restoration. Confirm the standard runtime works without either profiler.
- [x] Publish sanitized results covering query plans, retained and rejected experiments, rollback procedures, profiling recommendations and remaining risks. Identify any regression or missing evidence that prevents epic closure.

## Resolution

The [combined results](../../../docs/performance-checks.md#integrated-verification) cover 41 regular scenarios plus one added during review, both fault probes, four unprofiled workloads and a separate repeat of the slower cold mixed run. No schema changes were retained. No reproducible timing regression was established. Keep the countryless export fix and the optional synthetic diagnostics. Deployment and capacity remain unverified.
