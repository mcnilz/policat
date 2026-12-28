# 06: Observe queue delay and delivery attempts

**What to build:** Follow confirmation mail from enqueue through the existing spool worker to the local sink. Follow the [epic constraints](../spec.md#implementation-decisions).

**Blocked by:** [04: Measure signing and confirmation outcomes](04-request-signals.md)

**Status:** ready-for-agent

- [ ] Measure due depth and oldest overdue age from scheduled eligibility. Exclude future retries. Test empty, stalled worker, backlog and recovery, distinguishing stale observations from an empty queue.
- [ ] Verify Grafana panels for enqueue and send rates, retries, terminal failures, uncertain delivery and delay against queue state and Mailpit. Exercise temporary rejection, cancellation and overlapping workers without changing retry or suppression rules.
- [ ] Trace enqueue, claim and send where recorded. Demonstrate a safe link across the queue where practical, otherwise document the cost and show separate worker traces with time correlation. Verify retries and successive jobs cannot inherit unrelated context.
