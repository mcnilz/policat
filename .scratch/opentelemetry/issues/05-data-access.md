# 05: Observe database and cache work under contention

**What to build:** Show where signing time goes during simultaneous filtered search and CSV export. Follow the [epic constraints](../spec.md#implementation-decisions).

**Blocked by:** [04: Measure signing and confirmation outcomes](04-request-signals.md)

**Status:** ready-for-agent

- [x] Verify correctly nested PDO/MySQL and Memcached client spans on recorded paths, including direct PDO and Doctrine where used. Check hit, miss, invalidation and controlled failures without duplicate spans or payload capture.
- [x] Compare unsampled operation counts and timings with independent cold and warm controls. Distinguish client latency from server work and cache misses from failures.
- [x] Add Grafana panels aligning submit and confirm tails with search and export activity, SQL volume and duration, cache hits, misses and invalidations. Prove actual overlap using the mixed profiles.
- [x] Use MySQL Community Performance Schema summary deltas over matching time windows with minimal access. Test resets and unavailable data. Export only safe aggregates, never statement text, digests or individual trace associations.

## Resolution

The [client control](../../../docs/telemetry.md#database-and-cache) saw exactly two successful MySQL calls and one failure, one each of cache write, hit, miss, delete and failure in both nested spans and independent-of-sampling totals. Direct and prepared SQLite stayed out. Mixed cold and warm runs passed with 19/19 submissions and 18/18 confirmations overlapping search and export. See the guide for differences between Doctrine, PDO and server intervals. The disposable grant is limited to event names and two summary columns. `node test/telemetry/statement-window.cjs` covers missing rows, resets and precision. Grafana returned positive call, duration and cache rates in `services.mjs`.
