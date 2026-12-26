# 15: Measure signing during concurrent search and export

**What to build:** An operator can quantify how concurrent filtered searches and downloads affect signing and confirmation.

**Blocked by:** [10: Characterize participant search and filtering](10-characterize-participant-search-and-filtering.md), [11: Verify participant and subscriber exports](11-verify-participant-and-subscriber-exports.md), [14: Measure cold and warm signing performance](14-measure-cold-and-warm-signing-performance.md)

**Status:** ready-for-agent

- [ ] Repeat the signing-only comparison with both filtered search and export running concurrently. Hold the signing mix, fixture distribution, resource limits, cache preparation and run protocol constant.
- [ ] Demonstrate actual workload overlap for cold and warm runs. Reconcile search and download identities with the expected authorized sets at defined cutoffs while signings arrive.
- [ ] Compare throughput, operation latency percentiles, errors, confirmation outcomes, queue lag, SQL activity, cache behavior and resource costs with the signing-only baseline.
- [ ] Report run-to-run variation, overhead, missing observations and incorrect results alongside timing differences. Keep raw captures local and defer tuning.
