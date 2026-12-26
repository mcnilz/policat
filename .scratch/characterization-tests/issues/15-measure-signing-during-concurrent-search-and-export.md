# 15: Measure signing during concurrent search and export

**What to build:** An operator can quantify how concurrent filtered searches and downloads affect signing and confirmation.

**Blocked by:** [10: Characterize participant search and filtering](10-characterize-participant-search-and-filtering.md), [11: Verify participant and subscriber exports](11-verify-participant-and-subscriber-exports.md), [14: Measure cold and warm signing performance](14-measure-cold-and-warm-signing-performance.md)

**Status:** ready-for-agent

- [x] Repeat the signing-only comparison with both filtered search and export running concurrently. Hold the signing mix, fixture distribution, resource limits, cache preparation and run protocol constant.
- [x] Demonstrate actual workload overlap for cold and warm runs. Reconcile search and download identities with the expected authorized sets at defined cutoffs while signings arrive.
- [x] Compare throughput, operation latency percentiles, errors, confirmation outcomes, queue lag, SQL activity, cache behavior and resource costs with the signing-only baseline.
- [x] Report run-to-run variation, overhead, missing observations and incorrect results alongside timing differences. Keep raw captures local and defer tuning.

## Resolution

Review found differing setup data in the initial comparison below. The [replacement series](../../../docs/matched-measurements.md) used the same fixtures and sessions throughout all eight completed runs. All 597 searches and 590 downloads matched. Both competing operations overlapped at least 18 submissions and 11 confirmations per mixed run.

The [mixed measurement protocol and comparison](../../../docs/concurrent-measurements.md) records two cold and two warm passes at bdd8bf5. Each completed 18 new verifications. At least 15 submissions and 14 confirmations per run overlapped both competing operations in PHP. All 597 filtered searches and 599 strict subscriber files matched the fixed authorized sets.

Cold measured 1.65–1.67 verified signings/s and warm 1.60–1.73. The earlier warm signing-only range was 1.86–2.07. Other Docker workloads and short runs limit attribution. The competing campaigns were static. No within-action moving cutoff or tuning was tested.
