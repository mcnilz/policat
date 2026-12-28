# Signing with identical starting data

Use the [Epic 7 baseline](performance-baseline.md) for current comparisons. This report preserves the corrected Epic 2 comparison. Earlier measurements in the [coverage report](characterization-baseline.md) used different starting data. After review, both workloads create the same six signing widgets, one counted duplicate control, 19 export fixtures and two authenticated competitor sessions before preparing the cache. Only the mixed runs issue competing requests during measurement.

Run the [signing-only series](signing-measurements.md) followed by the [mixed series](concurrent-measurements.md) sequentially on an idle Docker host. Repeat failed states separately. The first cold run used `13fbd43`, the remaining runs used `f37c37e` with the same measurement code and setup. The environment and resource limits match the [repeat run](characterization-baseline.md#reproduce). Each cold start had zero cache files and hits. Warm starts had 80 files and 78 warm-up hits.

## Signing results

Each complete run produced 75 successful HTTP samples, including one expected duplicate rejection in 19 submissions. The six signing widgets reconciled to 0/1/1 pending/counted/verified before submission, 18/1/1 before confirmation and 0/19/19 afterwards. Rates exclude competing requests and include time between batches. Times in ms give p50 and the shared p95 and p99 (maximum).

| Run | Seconds | HTTP/s | Verified/s | Script | Page | Submit | Confirm | Mail lag | End to end |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Alone cold 1 | 7.65 | 9.8 | 2.35 | 4/56 | 4/48 | 100/159 | 22/73 | 1813/2182 | 5652/6098 |
| Alone warm 1 | 7.273 | 10.31 | 2.47 | 4/41 | 4/8 | 103/130 | 26/76 | 1841/2110 | 5427/5824 |
| Alone warm 2 | 6.677 | 11.23 | 2.7 | 5/35 | 4/8 | 109/139 | 18/56 | 1854/2194 | 4953/5319 |
| Alone cold 2 | 6.903 | 10.86 | 2.61 | 4/55 | 4/62 | 99/148 | 20/91 | 1793/2215 | 4940/5332 |
| Mixed cold 1 | 8.167 | 9.18 | 2.2 | 5/57 | 5/70 | 148/173 | 30/91 | 2072/2706 | 5988/6514 |
| Mixed warm 1 | 7.9 | 9.49 | 2.28 | 4/40 | 4/34 | 155/169 | 23/69 | 2096/2550 | 5817/6335 |
| Mixed warm 2 | 8.225 | 9.12 | 2.19 | 5/41 | 5/23 | 152/175 | 26/80 | 2131/2612 | 6032/6625 |
| Mixed cold 2 | 8.538 | 8.78 | 2.11 | 5/55 | 5/61 | 170/196 | 32/73 | 2150/2865 | 6280/6850 |

**Failed attempt.** Before the second completed warm run alone, one of 17 attempted confirmations returned HTTP 500. One planned confirmation was never attempted. The final database probe found two pending, 17 counted and 17 verified, including the setup control. Only 16 new signings completed. This attempt is excluded from the tables. The cause remains open.

## Competing requests

All 597 searches matched the 12 expected participants and all 590 files matched the two eligible subscribers. They concern separate static campaigns. The overlap column counts submissions and confirmations with positive three-way overlap in PHP. Each workload cell gives completed operations followed by p50/p95/p99 in ms, including client validation. Each file requires three HTTP requests.

| Run | Overlap | Search during submission | Search during confirmation | Export during submission | Export during confirmation |
| --- | --- | --- | --- | --- | --- |
| Mixed cold 1 | 18/14 | 70 at 75/94/111 | 81 at 61/83/95 | 67 at 76/104/167 | 79 at 62/90/114 |
| Mixed warm 1 | 19/11 | 70 at 69/88/99 | 81 at 58/83/98 | 69 at 68/93/152 | 82 at 58/84/107 |
| Mixed warm 2 | 18/18 | 67 at 75/95/105 | 80 at 61/88/110 | 66 at 74/96/191 | 80 at 60/87/131 |
| Mixed cold 2 | 18/12 | 68 at 79/110/123 | 80 at 61/93/100 | 68 at 75/129/150 | 79 at 63/90/112 |

## Resource use

| Run | VM CPU % | Used MiB | Disk in/out KiB | Generator CPU s | Generator peak MiB |
| --- | --- | --- | --- | --- | --- |
| Alone cold 1 | 14.06 | 1863.14 | 0/27844 | 24.13 | 531.85 |
| Alone warm 1 | 13.21 | 1866.65 | 0/29656 | 20.92 | 536.56 |
| Alone warm 2 | 12.5 | 1888.79 | 0/29372 | 17.92 | 527.98 |
| Alone cold 2 | 13.63 | 1921.2 | 0/26672 | 18.24 | 534.11 |
| Mixed cold 1 | 22.13 | 1911.27 | 0/57344 | 25.06 | 534.37 |
| Mixed warm 1 | 21.95 | 1947.36 | 0/57748 | 24.24 | 532.14 |
| Mixed warm 2 | 23.2 | 1905.27 | 0/57452 | 26.2 | 533.56 |
| Mixed cold 2 | 23.32 | 1936.03 | 0/58108 | 26.36 | 535.62 |

The mixed runs completed 2.11–2.28 new verifications/s against 2.35–2.70 alone. Submission medians increased in both cache states. Two short bursts per state cannot establish a capacity limit or distinguish server contention from generator overhead. The [profiling limits](signing-measurements.md#instrumentation-and-limits) apply, including host statistics from the Linux VM only.

## HTTP instrumentation

SQL shows mean reads, writes, begins, commits, rollbacks and milliseconds per request. Cache totals show hits, misses, deletes, tag writes, tag removals, stale versions, new tags and version advances. The test cache reads the previous version before each tag write. A successful write to an absent tag counts as creation. A higher version of an existing tag counts as invalidation. The extra read adds overhead and is not atomic with the write. Concurrent updates can affect classification. No version advances were observed in the measured requests. This says nothing about invalidation outside those windows.

| Run | Operation | Requests | SQL per request | Cache totals | Peak PHP KiB |
| --- | --- | --- | --- | --- | --- |
| Alone cold 1 | script | 19 | 1.05/0/0/0/0/0.85 | 26/37/0/61/0/0/29/0 | 2456 |
| Alone cold 1 | page | 19 | 1.89/0/0/0/0/1.66 | 61/32/0/35/0/0/3/0 | 3406 |
| Alone cold 1 | submit | 19 | 6.79/7.74/1.89/1.89/0/14.19 | 267/16/0/5/0/0/0/0 | 3616 |
| Alone cold 1 | confirm | 18 | 5.56/1.5/1.17/1.17/0/6.82 | 356/32/0/22/0/0/0/0 | 2377 |
| Alone warm 1 | script | 19 | 0/0/0/0/0/0 | 19/0/0/0/0/0/0/0 | 619 |
| Alone warm 1 | page | 19 | 0/0/0/0/0/0 | 19/0/0/0/0/0/0/0 | 660 |
| Alone warm 1 | submit | 19 | 6.84/7.74/1.89/1.89/0/15.78 | 267/17/0/5/0/0/0/0 | 3616 |
| Alone warm 1 | confirm | 18 | 5.67/1.5/1.17/1.17/0/7.49 | 356/34/0/20/0/0/0/0 | 2377 |
| Alone warm 2 | script | 19 | 0/0/0/0/0/0 | 19/0/0/0/0/0/0/0 | 619 |
| Alone warm 2 | page | 19 | 0/0/0/0/0/0 | 19/0/0/0/0/0/0/0 | 660 |
| Alone warm 2 | submit | 19 | 6.79/7.74/1.89/1.89/0/15.94 | 265/18/0/5/0/0/0/0 | 3616 |
| Alone warm 2 | confirm | 18 | 5.72/1.5/1.17/1.17/0/5.68 | 357/34/0/20/0/0/0/0 | 2377 |
| Alone cold 2 | script | 19 | 1.05/0/0/0/0/0.81 | 26/37/0/61/0/0/29/0 | 2456 |
| Alone cold 2 | page | 19 | 1.89/0/0/0/0/1.21 | 63/30/0/34/0/0/2/0 | 3410 |
| Alone cold 2 | submit | 19 | 6.84/7.74/1.89/1.89/0/14.61 | 267/17/0/6/0/0/0/0 | 3616 |
| Alone cold 2 | confirm | 18 | 5.72/1.5/1.17/1.17/0/10.13 | 356/35/0/19/0/0/0/0 | 2377 |
| Mixed cold 1 | script | 19 | 1.05/0/0/0/0/0.91 | 28/35/0/60/0/0/28/0 | 2449 |
| Mixed cold 1 | page | 19 | 1.89/0/0/0/0/1.59 | 61/32/0/34/0/0/2/0 | 3406 |
| Mixed cold 1 | submit | 19 | 6.79/7.74/1.89/1.89/0/22.95 | 267/16/0/5/0/0/0/0 | 3617 |
| Mixed cold 1 | confirm | 18 | 5.72/1.5/1.17/1.17/0/7.17 | 359/32/0/24/0/0/0/0 | 2377 |
| Mixed cold 1 | search | 151 | 35/0/0/0/0/18.83 | 0/0/0/0/0/0/0/0 | 3840 |
| Mixed cold 1 | export | 438 | 5/1/1/1/0/5.29 | 0/0/0/0/0/0/0/0 | 3500 |
| Mixed warm 1 | script | 19 | 0/0/0/0/0/0 | 19/0/0/0/0/0/0/0 | 619 |
| Mixed warm 1 | page | 19 | 0/0/0/0/0/0 | 19/0/0/0/0/0/0/0 | 660 |
| Mixed warm 1 | submit | 19 | 6.89/7.74/1.89/1.89/0/19.5 | 267/18/0/7/0/0/0/0 | 3616 |
| Mixed warm 1 | confirm | 18 | 5.11/1.5/1.17/1.17/0/6.38 | 359/21/0/16/0/0/0/0 | 2377 |
| Mixed warm 1 | search | 151 | 35/0/0/0/0/18.48 | 0/0/0/0/0/0/0/0 | 3840 |
| Mixed warm 1 | export | 453 | 5/1/1/1/0/5.02 | 0/0/0/0/0/0/0/0 | 3500 |
| Mixed warm 2 | script | 19 | 0/0/0/0/0/0 | 19/0/0/0/0/0/0/0 | 619 |
| Mixed warm 2 | page | 19 | 0/0/0/0/0/0 | 19/0/0/0/0/0/0/0 | 660 |
| Mixed warm 2 | submit | 19 | 6.79/7.74/1.89/1.89/0/18.16 | 266/17/0/5/0/0/0/0 | 3616 |
| Mixed warm 2 | confirm | 18 | 5.67/1.5/1.17/1.17/0/8.14 | 357/33/0/23/0/0/0/0 | 2377 |
| Mixed warm 2 | search | 147 | 35/0/0/0/0/19.61 | 0/0/0/0/0/0/0/0 | 3840 |
| Mixed warm 2 | export | 438 | 5/1/1/1/0/5.49 | 0/0/0/0/0/0/0/0 | 3500 |
| Mixed cold 2 | script | 19 | 1/0/0/0/0/0.89 | 28/34/0/60/0/0/28/0 | 2456 |
| Mixed cold 2 | page | 19 | 1.89/0/0/0/0/1.43 | 61/32/0/34/0/0/2/0 | 3406 |
| Mixed cold 2 | submit | 19 | 6.79/7.74/1.89/1.89/0/27.73 | 267/16/0/5/0/0/0/0 | 3617 |
| Mixed cold 2 | confirm | 18 | 5.72/1.5/1.17/1.17/0/8.68 | 356/35/0/23/0/0/0/0 | 2377 |
| Mixed cold 2 | search | 148 | 35/0/0/0/0/20.28 | 0/0/0/0/0/0/0/0 | 3840 |
| Mixed cold 2 | export | 441 | 5/1/1/1/0/5.61 | 0/0/0/0/0/0/0/0 | 3500 |
