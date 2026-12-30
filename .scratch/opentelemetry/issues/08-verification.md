# 08: Verify overhead, isolation and recovery

**What to build:** Decide whether operators can enable collection safely and understand its measured costs. Follow the [epic constraints](../spec.md#implementation-decisions).

**Blocked by:** [05: Observe database and cache work under contention](05-data-access.md), [06: Observe queue delay and delivery attempts](06-mail.md), [07: Connect same-origin widget AJAX to PHP](07-widget.md)

**Status:** ready-for-agent

- [x] Before measurement record numeric tolerances for overhead, export waits and resource limits. Repeat the Epic 7 smoke and four matched profiles off, on at a documented budget and with an unreachable or stalled collector. Test backend interruption and recovery separately.
- [ ] Verify the complete recorded widget path through PHP and client spans, worker evidence, dashboards and error navigation. Check unsampled counts against independent controls and account for loss during outages. Record coverage and costs before extending to other existing services.
- [ ] Apply the spec’s comparison protocol. Reconcile durable outcomes and failed attempts, repeat outliers and report deltas against tolerances. Block closure on unexplained regressions, sensitive exposure or unbounded costs.
- [ ] Repeat privacy probes through browser, caches, OTLP and stored signals. Publish sanitized results and a tested operator guide covering configuration, budget, retention, failure diagnosis, disablement and cleanup. Hand remaining operational risks to Epic 8.

## Comments

Before the matched profiles, use provisional local acceptance thresholds of zero additional business errors or disclosure, at most 10% throughput loss, 20% p95/p99 increase or 10 ms absolute increase (whichever allows more), 25% additional application CPU per completion and 2 MiB additional peak PHP memory. Limit network wait to 150 ms per execution, 16 KiB per signal, no retry. Keep the existing PHP and MySQL limits. Limit the optional LGTM service to 2 CPUs, 2 GiB and 512 MiB temporary data. Report inconclusive samples and repeat outliers before making an enablement decision.

28 December 2026 · [Measurements and failed attempts](../../../docs/telemetry-measurements.md) cover three smokes, twelve measured runs, nine repeats, separate collector interruption and recovery and additional mixed runs against LGTM. Keep this issue open. The mixed profiles repeatedly exceeded CPU and latency tolerances at high admission. The [SQLite export fix](../../operational-readiness/issues/02-export-cache.md#resolution) passed repeated mixed controls. Local development enables collection by default. Production enablement remains unverified. The [operator guide](../../../docs/telemetry.md) covers isolation, credentials, limits and cleanup. The [mail validator](../../operational-readiness/issues/01-mail-validator.md) remains an independent release blocker.

30 December 2026 · [Per-request CPU measurements](../../../docs/telemetry-measurements.md#per-request-cpu-cost) show lower shutdown cost after replacing duplicate aggregation with SDK data points. The randomized comparison covers search and export only. Whole-container overhead remains variable and preview latency crossed the limit. Keep the issue open pending repeatable end-to-end controls.
