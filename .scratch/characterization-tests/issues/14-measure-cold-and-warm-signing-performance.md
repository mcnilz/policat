# 14: Measure cold and warm signing performance

**What to build:** An operator can reproduce signing-only measurements and distinguish request throughput from completed participation.

**Blocked by:** [13: Restore the JMeter signing workflow](13-restore-the-jmeter-signing-workflow.md)

**Status:** ready-for-agent

- [ ] Define fixture distribution, request mix, resource limits, cache preparation, warm-up, concurrency, duration and repeat count. Separate setup from measured traffic and restore equivalent starting states.
- [ ] Compare cold and warm runs with minimal, typical and extended forms, duplicates, verification and locally retained action kinds. Verify actual cache state and document exclusions.
- [ ] Report requests and completed signings per second, errors, per-operation p50, p95 and p99 latency, queue lag and end-to-end confirmation time. Reconcile attempts, pending, counted and verified outcomes.
- [ ] Measure SQL reads, writes, transaction boundaries and SQL time per request, cache hits and invalidations, PHP peak memory, host CPU, RAM and disk I/O.
- [ ] Document instrumentation overhead, load generator cost, variability and gaps. Provide a sanitized baseline and repeatable command without imposing historical performance targets.
