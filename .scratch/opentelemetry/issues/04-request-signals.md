# 04: Measure signing and confirmation outcomes

**What to build:** Show operators which requests fail and how long each step takes, even with no traces admitted. Follow the [epic constraints](../spec.md#implementation-decisions).

**Blocked by:** [02: Provision the optional local Grafana stack](02-local-stack.md), [03: Enforce one paced trace budget per installation](03-trace-budget.md)

**Status:** ready-for-agent

- [x] Count every handled request and error in both apps independently of sampling and log suppression. Reconcile counts and duration histograms across FPM workers and restarts at zero and nonzero budgets with a healthy collector.
- [x] Separate submission, preview and explicit confirmation. Check valid, invalid, duplicate, replay and controlled server failure against application outcomes including HTTP 200 validation. Preserve indistinguishable public duplicate responses.
- [x] In provisioned Grafana panels verify rates, validation versus technical failures and p95/p99 by operation against known samples and documented bucket precision. Show sample counts and empty intervals.
- [x] From a recorded failure navigate to its trace and matching structured logs and back. Verify no dead trace link for unrecorded errors. Flood a repeated error and check bounded log volume, suppression totals and complete error metrics.

## Resolution

The [dashboard and checks](../../../docs/telemetry.md#signing-dashboard) verified 13 controlled errors, four invalid outcomes, suppression totals, histogram quantiles and two-way lookup through the Grafana data source API. Sixteen actual HTTP 500 responses across a graceful FPM reload reconciled with counters and histograms at both 12 and zero traces per minute. This tests query results and provisioning, not a visual browser review.

Disposable Chromium signing at zero yielded 65 executions, one accepted submission, review and confirmation and no trace. Protection recorded 17 invalid submissions, one accepted submission and one duplicate. Concurrency recorded 12 accepted, eight duplicate, 12 reviews, eight confirmed and eight rejected confirmations, 637 execution metrics and 620 traces. Public paired submit responses remained successful, confirmation pairs accepted once and rejected once. Replays share the invalid category to avoid inferring the existence of a signing. A counter describes a completed PHP execution, not a durable transaction receipt.
