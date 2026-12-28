# Characterization baseline at bf26aff

Use the [Epic 7 baseline](performance-baseline.md) for current performance comparisons. Within Epic 2, the [post-review comparison](matched-measurements.md) superseded the timings below with identical starting fixtures, separate cache creation and invalidation counts, and a final database check after a failed batch.

This report records the repeat run for [Epic 2](../.scratch/characterization-tests/spec.md). At that revision, a passing scenario could reproduce a defect. The [retry test](../test/characterization/retries.cjs) now requires the signing to stay counted during a later opt-in. The [withdrawal test](../test/characterization/withdrawal.cjs) checks ticket contents, file revocation and mail cancellation.

## Reproduce

Use the [functional prerequisites](characterization.md) from a clean checkout in PowerShell 7. The repeat used Windows, PowerShell 7.7.0, Docker Engine 29.10.2, Compose 5.8.1 and a Linux VM with 21 CPUs and 16,000 MiB. At `bf26aff`, each invocation initialized schema 250 on MySQL 8.4 with generated secrets, synthetic data, an internal network and Mailpit. Current installations use [schema version 4](local-development.md#database-baseline). Keep captures local. Never run the historical stress plan against a live service.

```powershell
$scenarios = 'signing','verification','retries','concurrency','waves','maintenance','withdrawal',
             'localization','access','search','exports','increments'
foreach ($name in $scenarios) {
    ./characterize.ps1 -Scenario $name
    if ($LASTEXITCODE) { throw "Failed scenario $name" }
}
```

For one row below use `./characterize.ps1 -Scenario <name>`. Run `exports-diagnostic` and `increments-diagnostic` separately. Only these two disposable stacks omit STRICT_TRANS_TABLES. Run `jmeter` before the two measurement series. Check cleanup separately with `./characterize.ps1 -ForceFailure` (expected exit 1). The independent [Epic 1 checks](local-development.md) also passed. In a separate disposable checkout the only temporary changes were unique PHP and browser image tags. With an isolated test project, `./dev.ps1` ran `assets`, `start`, `init`, `smoke` and `browser` in order. Schema 250, blocked external routing and local SMTP were verified. The public count excluded the pending signing and reached one after confirmation.

All twelve regular scenarios, both diagnostics and the single JMeter check passed. The forced failure stopped at the first database check with exit 1. After measurements and again after the forced failure all 16 unrelated volumes remained. No characterization containers, networks, volumes, private tags or temporary run directories remained. Review and remove the three [local captures](localization.md#local-review) separately.

## Confirmed requirements

The earlier decision at a45f7cf was superseded. Exporting counted but unverified addresses is a [confirmed bug](export-characterization.md#subscriber-export-rule). [Subscriber lists and searches](search-characterization.md#subscriber-visibility-decision) also require confirmed opt-ins. The epic also requires disjoint increments for unchanged records and reconciliation with a full file at the same cutoff.

## Observed behavior

Rows follow the acceptance checks in spec order. Links give fixtures, actors, steps and limits.

| Check | Scenario | Result |
| --- | --- | --- |
| T1.1 | [verification](verification.md) | All six initial counts matched. Required verification left both choices pending. The other four counted immediately. Only the subscribers-only setting without opt-in skipped mail. Five links verified without double counting. |
| T1.2 | [retries](retries.md) | Invalid submissions created nothing. Retry replaced the pending row and its terms. A counted duplicate was rejected. Later opt-in replaced the counted row until reconfirmation. Replays added no mail or quota use. |
| T1.3 | [concurrency](concurrency.md) | Overlapping submissions produced two pending rows versus one sequentially. Both paths delivered two messages. Concurrent confirmation of one link left one verified signing. |
| T1.4 | [waves](waves.md) | No match created nothing. Each list and pledge action retained one signing and two sent waves. Repeat selection sent supporter confirmations without repeating target delivery. |
| T1.5 | [maintenance](maintenance-characterization.md) | Reminder after three days since update and deletion after fourteen since creation both excluded equality and counted controls. Batches processed 2, 1, 0 each. An old link still worked before deletion. |
| T1.6 | [withdrawal](withdrawal.md) | Unsubscription retained participation and search terms. Deletion removed both. Public count went 3 → 3 → 2 and fresh subscriber files 3 → 2 → 1. |
| T2.1 | [localization](localization.md) | Organizer published English and German. Fresh cross-origin sessions showed localized forms, assets and zero counters. Three fixed-viewport captures stayed local. |
| T2.2 | [access](access-characterization.md) | Six accounts exercised 84 cases, including 68 denials. Other accounts could neither process nor retrieve the five available files. No disclosure or unauthorized mutation observed. |
| T2.3 | [search](search-characterization.md) | Normalized and combined filters, empty results, replaced terms and pages of 20, 20 and 1 matched. Counted unverified opt-ins appeared within owner scope. Pending matches stayed out of the rows. |
| T2.4 | [exports, exports-diagnostic](export-characterization.md) and [increments, increments-diagnostic](incremental-exports.md) | Five subscriber files matched. Seven participant files matched only in diagnostic mode. Independent action increments reconciled without overlap (2 + 1 subscribers, 12 + 2 diagnostic participants). Immediate repeats offered no increment. |
| T2.5 | [increments, increments-diagnostic](incremental-exports.md#referral-display) | One local referral display changed only that full-file row and reopened its mail export. Neither CSV history offered another increment. |
| T3.1 | [jmeter](jmeter.md) | Both stress entry points returned 404. Four normal samples, no stress code, one pending submission and then one verified signing via Mailpit. |
| T3.2 | [jmeter-cold, jmeter-warm](signing-measurements.md) | Two threads across minimal, typical and extended petitions, email, list and pledge. Each run attempted 18 new signings and one counted duplicate. |
| T3.3 | [jmeter-mixed-cold, jmeter-mixed-warm](concurrent-measurements.md) | Filtered searches and owner CSVs shared PHP time with signing in both batches. Each search matched 12 participants and each file two subscribers. |
| T3.4 | Both series below | Rates include inter-batch waits. Each completed run reconciled pending/counted/verified totals of 0/1/1 → 18/1/1 → 0/19/19. |
| T3.5 | Both series below | HTTP profiles covered Doctrine reads, writes, transaction events, SQL time, cache events and PHP peak memory. VM and generator counters bracketed the batches. |

## Repeat measurements

Run the [signing-only loop](signing-measurements.md) followed by the [mixed loop](concurrent-measurements.md), one invocation at a time. Both use cold, warm, warm, cold. Cold resets the Symfony file cache. Warm adds two GET passes. The mixed fixture also includes static records in other actions. The signing rates exclude competing HTTP requests.

Eight completed runs each had 75 successful signing HTTP samples, including one expected duplicate rejection. Times in milliseconds show p50 / shared p95 and p99 (the maximum with 18–19 samples).

| Load and cache | Seconds | HTTP/s | Verified/s | Script | Page | Submit | Confirm | Mail lag | End to end |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Alone cold 1 | 6.374 | 11.77 | 2.82 | 4/57 | 4/49 | 97/143 | 21/56 | 1766/2129 | 4526/4910 |
| Alone warm 1 | 6.35 | 11.81 | 2.83 | 4/36 | 4/8 | 94/138 | 20/68 | 1769/2025 | 4566/4965 |
| Alone warm 2 | 6.17 | 12.16 | 2.92 | 4/33 | 4/9 | 100/123 | 18/62 | 1789/2051 | 4443/4851 |
| Alone cold 2 | 6.271 | 11.96 | 2.87 | 3/61 | 3/45 | 94/117 | 19/61 | 1739/2053 | 4511/4916 |
| Mixed cold 1 | 9.377 | 8 | 1.92 | 4/56 | 5/63 | 161/182 | 36/99 | 2168/2834 | 6907/7548 |
| Mixed warm 1 | 9.347 | 8.02 | 1.93 | 5/40 | 5/10 | 170/225 | 32/79 | 2201/2817 | 7028/7578 |
| Mixed warm 2 | 9.117 | 8.23 | 1.97 | 5/40 | 5/7 | 154/200 | 27/74 | 2156/2697 | 6882/7500 |
| Mixed cold 2 | 8.545 | 8.78 | 2.11 | 4/60 | 5/57 | 146/183 | 26/64 | 2141/2636 | 6410/6905 |

All 642 searches and 634 downloads matched in the completed mixed runs. Overlap covered 17–19 submissions and 15–18 confirmations per run. Per batch, search p50/p95/p99 ranged over 56–77 / 82–108 / 95–142 ms and export over 57–76 / 79–152 / 89–221 ms.

Warm preparation yielded 80 files and 78 hits versus zero each cold. Warm scripts and pages had one hit and no measured SQL per request. Submissions averaged 6.79–6.89 reads, 7.74 writes, 1.89 begins and commits, zero rollbacks and 12.18–14.75 ms SQL alone versus 21.49–24.55 ms mixed. Peak PHP allocation for submission was 3,616–3,617 KiB. Tag writes include initial creation, so the exact number of invalidations remains unknown.

| Load | VM CPU % | Used MiB | Disk in/out KiB | Generator CPU s | Generator peak MiB |
| --- | ---: | ---: | ---: | ---: | ---: |
| Alone | 12.96–13.66 | 1742–1812 | 0 / 19980–25992 | 17.89–18.72 | 390–409 |
| Mixed | 22.07–23.04 | 1919–1954 | 0 / 60448–61892 | 25.42–28.93 | 532–549 |

Throughput was lower with competing work. Two short bursts per state cannot isolate contention from extra fixtures, generator overhead or host variability. The [instrumentation limits](signing-measurements.md#instrumentation-and-limits) include uncalibrated profiling, missing raw PDO and worker SQL, delayed writeback and no Windows host telemetry.

**Failed attempts.** The first solo cold and first mixed warm attempts each reached 18 pending and one counted, then recorded one HTTP 500 among 17 confirmation samples. The latter also reported search and export failures after 92 and 91 matches during confirmation. Cause, final counts and whether competitor failures were independent remain unknown. Both states were repeated and the incomplete attempts excluded above.

## Suspected defects and privacy findings

- [Simultaneous submissions](concurrency.md) could retain two pending rows for one identity. Epic 2 did not test both distinct links. The [Epic 6 concurrency test](../test/characterization/concurrency.cjs) covers both approval orders and concurrent use.
- [Deletion](withdrawal.md) left an earlier file accessible to its owner and identity details in a ticket. The worker delivered queued thank-you mail after deletion. No owner notification arrived in the ten-second observation window. [Epic 6 resolved these findings](withdrawal.md#owner-follow-up).
- [Strict exports](export-characterization.md) returned HTTP 500 for nine participant creation requests and two campaign subscriber preparations. All four diagnostic campaign preparations failed. [The investigation](../.scratch/characterization-tests/issues/09-verify-campaign-and-widget-access-boundaries.md) points to integer conversion and a missing action.

## Unresolved decisions and limits

The [duplicate submission rule](concurrency.md#participation-rule), [repeat recipient selection](waves.md#repeat-recipient-selection), [denial of unauthorized subscriber requests](access-characterization.md#subscriber-access-decision), [incremental CSV rule](incremental-exports.md#incremental-csv-rule) and [unresolved deletion ticket deadlines](withdrawal.md#unresolved-deletion-tickets) are settled.

Epic 2 left strict participant files and campaign CSV contents unverified. [Epic 3](php-modernization.md#reproduce-the-functional-checks) closed that gap. See the [current export checks](export-characterization.md) for verified subscriber access. The original run disabled billing, providers and external OpenECI. It covered list and pledge selection on the server and included fixed-target email only through confirmation. These results do not certify production readiness.
