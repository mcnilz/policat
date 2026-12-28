# 04: Measure signing and confirmation outcomes

**What to build:** Show operators which requests fail and how long each step takes, even with no traces admitted. Follow the [epic constraints](../spec.md#implementation-decisions).

**Blocked by:** [02: Provision the optional local Grafana stack](02-local-stack.md), [03: Enforce one paced trace budget per installation](03-trace-budget.md)

**Status:** ready-for-agent

- [ ] Count every handled request and error in both apps independently of sampling and log suppression. Reconcile counts and duration histograms across FPM workers and restarts at zero and nonzero budgets with a healthy collector.
- [ ] Separate submission, preview and explicit confirmation. Check valid, invalid, duplicate, replay and controlled server failure against application outcomes including HTTP 200 validation. Preserve indistinguishable public duplicate responses.
- [ ] In provisioned Grafana panels verify rates, validation versus technical failures and p95/p99 by operation against known samples and documented bucket precision. Show sample counts and empty intervals.
- [ ] From a recorded failure navigate to its trace and matching structured logs and back. Verify no dead trace link for unrecorded errors. Flood a repeated error and check bounded log volume, suppression totals and complete error metrics.
