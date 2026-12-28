# 06: Observe queue delay and delivery attempts

**What to build:** Follow confirmation mail from enqueue through the existing spool worker to the local sink. Follow the [epic constraints](../spec.md#implementation-decisions).

**Blocked by:** [04: Measure signing and confirmation outcomes](04-request-signals.md)

**Status:** ready-for-agent

- [x] Measure due depth and oldest overdue age from scheduled eligibility. Exclude future retries. Test empty, stalled worker, backlog and recovery, distinguishing stale observations from an empty queue.
- [x] Verify Grafana panels for enqueue and send rates, retries, terminal failures, uncertain delivery and delay against queue state and Mailpit. Exercise temporary rejection, cancellation and overlapping workers without changing retry or suppression rules.
- [x] Trace enqueue, claim and send where recorded. Demonstrate a safe link across the queue where practical, otherwise document the cost and show separate worker traces with time correlation. Verify retries and successive jobs cannot inherit unrelated context.

## Resolution

Review follow-up. A 100 ms delay before permanent SMTP rejection exposed a missing wait in the failure timing. The corrected span includes the delay. A new suppression before claim cancels the eighth enqueue, leaving twelve claims, three sends and four sink deliveries unchanged. The probe observed 55 CLI metric batches and 54 traces. All three status values now use a single database snapshot and its timestamp.

`mail-recovery -Telemetry probe` exercised competing workers, retries, cancellation and interruption with Mailpit. Seven enqueues, twelve claims, three successful send events, six temporary, one permanent and one exhausted failure. Four deliveries reached the sink including acceptance before a crash. Status showed one uncertain row and no overdue work after recovery. `services.mjs` checked provisioned rates and outcomes, two due rows, oldest age, future exclusion, stale observation gaps and recovery to zero. The [operator guide](../../../docs/telemetry.md#mail) explains the separate traces and correlation limits. Repeated CLI jobs in `check.mjs` used distinct trace IDs.
