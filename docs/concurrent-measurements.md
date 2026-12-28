# Signing during filtered search and export

Use the [Epic 7 baseline](performance-baseline.md) for current comparisons. The [corrected Epic 2 comparison](matched-measurements.md) initialized export data and sessions in both series. The earlier measurements below initialized them only for mixed runs.

Use PowerShell 7 from the repository root with the [local characterization setup](characterization.md). Run each scenario on an idle Docker host. Keep failed attempts separate and repeat the corresponding state.

```powershell
foreach ($state in 'cold','warm','warm','cold') {
    ./characterize.ps1 -Scenario "jmeter-mixed-$state"
    if ($LASTEXITCODE) { throw 'Discard this attempt.' }
}
```

## Protocol

The [signing-only protocol](signing-measurements.md) defines the six forms, setup duplicate, two threads, cache reset and priming, PHP and MySQL limits, worker, mailbox checks, rates, profiling and sampling limitations. The same runner adds the [19 export fixtures](export-characterization.md) and two independent sessions **before** the cache reset. They share the database and PHP pool with signers. At the start of each batch the authorized data is fixed. The load widgets belong to separate actions and campaigns, so the eligible sets remain constant even as new signings arrive. This workload cannot reveal errors in a moving export cutoff within the signing action.

- The North manager uses the [combined filter](search-characterization.md) for Park. Every result must include exactly the same 12 counted participants, including multiplicities.
- The first widget owner repeatedly creates, prepares and retrieves a full Pine subscriber CSV on strict MySQL. Each file must match both counted opt-ins, one verified and one unverified, including their widget, email and status. This avoids known failures of participant and campaign downloads. No SQL mode override applies.

Each actor repeats one operation at a time without think time until the signing batch finishes, then completes the last check. This includes JVM startup and shutdown, with Mailpit polling in the confirmation batch. Operation counts vary with duration. Signing HTTP/s excludes both competitors. The wait for the last competing checks after submission can increase delivery lag. Competitor latencies use client wall time including parsing and assertions. The export duration covers three HTTP requests. Measurements include creation of download history, browser memory, extra profiling, two timestamps per PHP request and the cost of checking each result. The host counters also include unrelated Docker work.

For each submission and confirmation, compare its PHP request interval with those for campaign searches and widget download requests. Count the signing request once if all three intervals share positive duration. Both batches must have at least one such request. The timestamps span FPM request start to the shutdown profiler in the same container. Overlap includes PHP waits and does not establish simultaneous SQL execution or lock contention.

## Mixed measurements at bdd8bf5

Signing times in ms show p50 / shared p95 and p99.

| Run | Seconds | Signing HTTP/s | Verified/s | Script | Page | Submit | Confirm | Mail lag | End-to-end |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Cold 1 | 10.921 | 6.87 | 1.65 | 10/89 | 7/94 | 166/223 | 50/111 | 2367/3082 | 8233/8853 |
| Warm 1 | 11.22 | 6.68 | 1.6 | 7/50 | 8/47 | 219/343 | 28/83 | 2725/3734 | 8156/8958 |
| Warm 2 | 10.392 | 7.22 | 1.73 | 6/47 | 6/52 | 184/203 | 30/81 | 2353/3036 | 7628/8356 |
| Cold 2 | 10.807 | 6.94 | 1.67 | 6/101 | 6/81 | 188/222 | 28/124 | 2378/3181 | 7597/8378 |

Overlap counts refer to the 19 submissions and 18 confirmations. Competitor times in ms show p50 / p95 / p99.

| Run | Batch | Overlap | Searches | Search ms | Files | Export ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Cold 1 | submit | 15 | 67 | 85/128/214 | 60 | 83/175/262 |
| Cold 1 | confirm | 14 | 78 | 96/120/148 | 79 | 91/123/183 |
| Warm 1 | submit | 19 | 63 | 109/169/220 | 65 | 103/186/245 |
| Warm 1 | confirm | 18 | 76 | 91/108/114 | 79 | 88/99/104 |
| Warm 2 | submit | 19 | 67 | 89/124/160 | 66 | 82/144/221 |
| Warm 2 | confirm | 18 | 84 | 79/108/121 | 85 | 78/99/154 |
| Cold 2 | submit | 19 | 73 | 106/131/193 | 74 | 100/140/218 |
| Cold 2 | confirm | 18 | 89 | 71/105/127 | 91 | 71/104/127 |

SQL means per HTTP request list reads, writes, begins, commits, rollbacks and milliseconds. Cache totals use the baseline G/g/D/P/E/v order. Memory is the maximum reported per request.

| Run | Operation | Requests | SQL | Cache | PHP KiB |
| --- | ---: | ---: | ---: | ---: | ---: |
| Cold 1 | script | 19 | 1/0/0/0/0/0.88 | 28/34/0/60/0/0 | 2456 |
| Cold 1 | page | 19 | 1.84/0/0/0/0/1.35 | 64/28/0/33/0/0 | 3406 |
| Cold 1 | submit | 19 | 6.84/7.74/1.89/1.89/0/28.85 | 266/18/0/6/0/0 | 3617 |
| Cold 1 | confirm | 18 | 5.61/1.5/1.17/1.17/0/10.78 | 359/30/0/24/0/0 | 2377 |
| Cold 1 | search | 145 | 35/0/0/0/0/24.91 | 0/0/0/0/0/0 | 3840 |
| Cold 1 | export | 417 | 5/1/1/1/0/7.16 | 0/0/0/0/0/0 | 3491 |
| Warm 1 | script | 19 | 0/0/0/0/0/0 | 19/0/0/0/0/0 | 619 |
| Warm 1 | page | 19 | 0/0/0/0/0/0 | 19/0/0/0/0/0 | 660 |
| Warm 1 | submit | 19 | 6.79/7.74/1.89/1.89/0/34.52 | 265/18/0/5/0/0 | 3617 |
| Warm 1 | confirm | 18 | 5.67/1.5/1.17/1.17/0/9.9 | 357/33/0/26/0/0 | 2377 |
| Warm 1 | search | 139 | 35/0/0/0/0/29.05 | 0/0/0/0/0/0 | 3840 |
| Warm 1 | export | 432 | 5/1/1/1/0/7.55 | 0/0/0/0/0/0 | 3500 |
| Warm 2 | script | 19 | 0/0/0/0/0/0 | 19/0/0/0/0/0 | 619 |
| Warm 2 | page | 19 | 0/0/0/0/0/0 | 19/0/0/0/0/0 | 660 |
| Warm 2 | submit | 19 | 6.89/7.74/1.89/1.89/0/24.77 | 265/20/0/7/0/0 | 3617 |
| Warm 2 | confirm | 18 | 5.72/1.5/1.17/1.17/0/8.24 | 357/34/0/21/0/0 | 2377 |
| Warm 2 | search | 151 | 35/0/0/0/0/23.73 | 0/0/0/0/0/0 | 3840 |
| Warm 2 | export | 453 | 5/1/1/1/0/6.17 | 0/0/0/0/0/0 | 3500 |
| Cold 2 | script | 19 | 1.05/0/0/0/0/1.1 | 25/38/0/61/0/0 | 2456 |
| Cold 2 | page | 19 | 1.84/0/0/0/0/3.9 | 63/29/0/33/0/0 | 3406 |
| Cold 2 | submit | 19 | 6.79/7.74/1.89/1.89/0/28.82 | 267/16/0/5/0/0 | 3616 |
| Cold 2 | confirm | 18 | 5.72/1.5/1.17/1.17/0/10.86 | 357/34/0/28/0/0 | 2377 |
| Cold 2 | search | 162 | 35/0/0/0/0/24.93 | 0/0/0/0/0/0 | 3840 |
| Cold 2 | export | 495 | 5/1/1/1/0/7.08 | 0/0/0/0/0/0 | 3509 |

| Run | VM CPU % | Used MiB of 16000 | Disk in/out KiB | Generator CPU s | Generator peak MiB |
| --- | ---: | ---: | ---: | ---: | ---: |
| Cold 1 | 30.57 | 2993.34 | 34096/487580 | 32.36 | 535.64 |
| Warm 1 | 29.9 | 2690.12 | 800/412248 | 36.7 | 476.28 |
| Warm 2 | 26.73 | 2443.66 | 800/208244 | 32.41 | 486.54 |
| Cold 2 | 30.43 | 3003.78 | 16/76464 | 37.08 | 474.48 |

All four runs passed. Each had 75 successful signing HTTP samples, one expected duplicate rejection, 18 new verifications and no pending records at the end. Cold started with zero cache files and hits, warm with 80 files and 78 hits. All 597 searches and 599 downloads matched. A preliminary check without interval instrumentation failed the overlap assertion as intended and is excluded.

## Comparison with signing alone

The [earlier series](signing-measurements.md#first-observations) measured 1.86–2.07 verified signings/s and 7.74–8.61 signing HTTP requests/s warm. With competing work the warm ranges were 1.60–1.73 and 6.68–7.22. Warm submission p50 rose from 122–165 to 184–219 ms and p95/p99 from 159–200 to 203–343 ms. Confirmation p50 overlapped (26–30 versus 28–30 ms) while p95/p99 went from 64–79 to 81–83 ms. Median delivery lag overlapped (2208–2369 versus 2353–2725 ms). Median end-to-end times went from 6241–7057 to 7628–8156 ms.

Warm script and page requests again showed one cache hit each and no measured SQL. Warm submissions still averaged 7.74 writes and 1.89 commits, with mean SQL time 24.77–34.52 ms versus 19.35–25.72 ms alone. The extra traffic added 35 reads per search and an average of five reads and one write per export HTTP request. Warm generator CPU went from 26.41–28.01 to 32.41–36.70 s and peak memory from 398–401 to 476–487 MiB. The browser container also keeps Playwright responses in memory until disposal or context shutdown.

Cold mixed throughput of 1.65–1.67 verified/s falls inside the wide 1.38–2.67 range alone. Cold mixed confirmation tails of 111–124 ms likewise fall between the earlier 64 and 611 ms. The two failed warm attempts in the earlier series did not recur here. Their causes remain unresolved.

Both series ran on a shared Docker host with possible unrelated activity. The earlier series used a smaller database without the static competitors and a profiler without interval stamps. Two short bursts per state cannot isolate contention from setup differences or host variability. No tuning recommendation follows.
