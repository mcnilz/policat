# 05: Observe database and cache work under contention

**What to build:** Show where signing time goes during simultaneous filtered search and CSV export. Follow the [epic constraints](../spec.md#implementation-decisions).

**Blocked by:** [04: Measure signing and confirmation outcomes](04-request-signals.md)

**Status:** ready-for-agent

- [ ] Verify correctly nested PDO/MySQL and Memcached client spans on recorded paths, including direct PDO and Doctrine where used. Check hit, miss, invalidation and controlled failures without duplicate spans or payload capture.
- [ ] Compare unsampled operation counts and timings with independent cold and warm controls. Distinguish client latency from server work and cache misses from failures.
- [ ] Add Grafana panels aligning submit and confirm tails with search and export activity, SQL volume and duration, cache hits, misses and invalidations. Prove actual overlap using the mixed profiles.
- [ ] Use MySQL Community Performance Schema summary deltas over matching time windows with minimal access. Test resets and unavailable data. Export only safe aggregates, never statement text, digests or individual trace associations.
