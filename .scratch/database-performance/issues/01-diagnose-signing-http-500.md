# 01: Diagnose intermittent HTTP 500 responses during signing and confirmation

**What to build:** Identify why submission and confirmation sometimes fail under load. Establish which changes persisted after each failure and how to reproduce it safely. This is the [Epic 7 investigation before tuning](../../../docs/modernization-plan.md#epic-7-failure-investigation-and-profiling).

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [x] Run the isolated JMeter smoke check, then repeat cold and warm signing alone and during simultaneous search and export. Use identical resource limits, synthetic data and the local mail sink. Record revisions, cache state, competing workloads and every failed or skipped operation.
- [x] Correlate each failing request with redacted application, PHP and database diagnostics. Distinguish HTTP 500 responses from setup failures and requests without a recorded status. Keep raw captures local and exclude identifiers, credentials and confirmation URLs.
- [x] Compare failed and successful controls against durable pending, counted and verified signings, related queue entries, sink deliveries and public counters. Account for the setup control and any partial or duplicate effects.
- [x] Document the cause of each reproduced failure with a regression case. For any unresolved failure, record the remaining uncertainty and the next diagnostic step. Preserve failed attempts alongside successful reruns.

## Comments

The [earlier submission](../../../docs/signing-measurements.md) and [confirmation](../../../docs/matched-measurements.md) findings predate Epic 5. The [Epic 5 results](../../../docs/frontend-build.md#combined-checks-on-2026-12-27) add two standalone failures observed while other characterization stacks were running.

| Run | Failed operation | Durable state including the verified setup control |
|---|---|---|
| Cold | 1 HTTP 500 in 17 attempted confirmations, 18 planned | 1 pending, 18 counted, 18 verified |
| Warm | 2 HTTP 500s in 14 attempted submissions, 19 planned | 12 pending, 1 counted, 1 verified |

Both sequential retries and both mixed runs passed. The cause and any connection between the failures remain unknown.

Run each scenario separately from the repository root.

```powershell
./characterize.ps1 -Scenario jmeter
./characterize.ps1 -Scenario jmeter-cold
./characterize.ps1 -Scenario jmeter-warm
./characterize.ps1 -Scenario jmeter-mixed-cold
./characterize.ps1 -Scenario jmeter-mixed-warm
```

The following checks use the disposable schema on `d74e5b7` with the investigation changes captured in `702afc0`. Use a separate run for each. The [observations and limitations](../../../docs/signing-failures.md) distinguish induced failures from unexplained historical attempts.

- `./characterize.ps1 -Scenario jmeter-failure-cold` creates one petition and submits three supporters. Reject verification in MySQL and let two supporters confirm concurrently. Expect two rollbacks, one skipped request and no additional mail. Removing the constraint and retrying completed all three signings. The initial reporter missed the second individual error.
- `./characterize.ps1 -Scenario jmeter-cache-cold` runs eight supporters per storage class with four concurrent clients. Start cold at submission and after the link previews. The previous storage raised HTTP 500 on a vanished lock. The current storage handled the same case as a miss. Reopening all links after failures produced the expected eight verified signings. The earlier exploratory run kept the cache warm after previews and saw no confirmation failure.

## Resolution

Verified on 28 December 2026. The [investigation](../../../docs/signing-failures.md) records the historical failures, controls, diagnostic limits and next checks. The smoke check and two sequential series passed with all 600 measured HTTP samples successful. Each profile ended with 19 verified signings including setup. The repeat series also verified public counter convergence.

The controlled cache comparison reproduced a disappearing lock file in the former storage during submission and confirmation. A failed submission rolled back. Two confirmations rolled back and another returned HTTP 500 after committing. Replaying all links left one verified signing and one confirmation message per supporter. The current storage already handles this case. No production change or performance tuning was needed.

The separate database interruption reproduced two concurrent failures and one skipped confirmation. The reporter now records both errors and correlates them with the two rollbacks. No untraced historical incident can be attributed conclusively to either experiment.

All 38 functional scenarios passed. After review, both fault scenarios passed again. A separate mixed warm rerun on `702afc0` with the review changes started with 79 cache files and 84 warm-up hits. All 19 submissions and 18 confirmations overlapped both competing operations. All 75 samples succeeded, the control received only one confirmation message and the six public counts converged to 19 in total.
