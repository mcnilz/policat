# 07: Verify confirmation mail and pending jobs under backlog

**What to build:** Show operators how quickly confirmation mail arrives and whether reminders and cleanup keep progressing when pending work accumulates.

**Blocked by:** 02: Establish a repeatable signing baseline

**Status:** ready-for-agent

- [ ] Create a synthetic backlog spanning multiple batches with due and future messages. Submit through the widget, run the real worker and confirm through Mailpit. Measure queue lag, delivery time, throughput and remaining work separately from HTTP time.
- [ ] Exercise retries and overlapping workers. Verify due ordering, cancellation, uncertain delivery handling and a single effective confirmation. Keep external delivery disabled.
- [ ] Run reminder and deletion jobs across the three-day and fourteen-day boundaries. Verify bounded progress, one reminder when due and removal of expired pending work while preserving counted signings with an expired opt-in.
- [ ] Capture plans for due mail, reminder and cleanup selection at representative volumes. Compare indexes, estimated and observed work, ordering and elapsed time.
- [ ] Use the paired runs from 02 to test one measured bottleneck if present. Record the decision with backlog progress, signing latency, writes and resource cost.
- [ ] If the schema changes, update the Doctrine schema, check generated output and verify fresh installation, forward migration and restoration before retaining the change.
