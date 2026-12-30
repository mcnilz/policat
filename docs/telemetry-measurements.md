# Epic 7B telemetry measurements

**Local development enables telemetry by default.** The performance harness still defaults to off for baseline measurements. The high-admission diagnostic exceeded the [predeclared limits](../.scratch/opentelemetry/issues/08-verification.md) in both mixed profiles, including the repeat. With warm competing traffic CPU per completion increased by 26.9% and 25.5%. Cold increases were 26% and 38.5%. Preview latency crossed the tail limit in all four comparisons. Removing the receiver did not consistently remove these regressions. None of the observed peak PHP differences approached 2 MiB. These results do not authorize deployment or establish capacity.

## Per-request CPU cost

30 December 2026 · The historical +28.5% was a comparison of two whole PHP container intervals. The old run has no worker timings. The gap cannot be attributed retrospectively to tracing, locking or any single function. With collection enabled even a request denied a trace exports counters, a histogram and client totals.

In the isolated [FPM probe](telemetry.md#php-cost-probe) with native protobuf, a temporary CPU breakdown of 100 denied requests after ten warmups measured median 46 µs for setup through admission and hooks, 71 µs for resource/context, 184 µs for provider setup, 249 µs for instruments and observations, 580 µs for collection through serialization and 249 µs for send and return. Individual medians need not sum to the total (1,406 µs). Binary OTLP gave 1,372 µs in one exploratory run. Preloading SDK classes gave inconsistent results under concurrent load. Neither experiment changed the shipped configuration.

The [SDK batch change](../lib/telemetry/ExecutionMetrics.php) in `b1992b3` removed the repeated meter pipeline. With the same FPM benchmark, denied CPU p50/p95 fell from 1,481/1,752 to 1,079/1,375 µs and extra PHP peak from 87.3 to 65.6 KiB. Recorded CPU fell from 2,892/3,249 to 2,454/2,985 µs. Cyclic GC p95 remained zero. Run `php test/telemetry/metrics.php` for OTLP bucket edges and `node test/telemetry/check.mjs` for the full execution interval, data minimization and failed sends. The first sandboxed loopback attempt dropped signals. The local rerun passed. Signing at zero admission returned 65 metric batches and no traces. Mail recovery returned 55 metric batches, 54 traces and one suppressed log.

### Warm mixed controls

Run `./characterize.ps1 jmeter-mixed-warm -Telemetry stack` and repeat with `off`. The first pair used the existing harness and overlapped exploratory probes. The next three sequential runs used the [worker CPU readings](jmeter.md#php-request-cpu). Old mounted the telemetry sources from `1bd0606` read-only. New used the updated exporter. All five runs passed with 18 new signings, a duplicate without additional delivery, 19 counted and verified, zero pending, public totals 3/4/3/3/3/3, authorized search and CSV results and zero business errors. Each stack run used twelve traces per minute, stored 19 accepted, 19 confirmed and one duplicate with zero reported drops. Each rate covers signing traffic. Times are p50/p95/p99 in ms.

| Run | HTTP/s, completed/s | Submit | Confirm | Mail lag | Search/export requests | PHP CPU ms, peak KiB | LGTM CPU ms, peak KiB, growth KiB |
| --- | --- | --- | --- | --- | --- | --- | --- |
| First off | 7.82,1.88 | 133,264,264 | 28,112,112 | 2869,3221,3221 | 149/342 | 17023,130684 | – |
| First new | 7.32,1.76 | 170,201,201 | 51,111,111 | 2857,3341,3341 | 137/312 | 19006,130604 | 5693,713928,1180 |
| Old | 8.84,2.12 | 161,198,198 | 28,66,66 | 2938,3387,3387 | 154/336 | 16649,131308 | 4188,716184,1196 |
| New | 8.89,2.13 | 161,201,201 | 33,72,72 | 2726,3183,3183 | 145/315 | 16278,133804 | 5290,689304,1228 |
| Off | 6.69,1.61 | 124,163,163 | 42,120,120 | 3108,3384,3384 | 150/354 | 19540,130888 | – |

| Run | MySQL statements, ms | Submit SQL | Confirm SQL | Submit cache | Confirm cache | PHP network bytes eth0, lo | VM CPU %, used/total MiB, disk in/out KiB |
| --- | --- | --- | --- | --- | --- | --- | --- |
| First off | 11363,4525.388 | 13,7.74,1,1,0,24.57 | 5.94,1.5,1,1,0,8.33 | 286,16,0,5,0,0,0,0 | 360,17,0,14,0,0,0,0 | 50090325,256670 | 22.54,2042.16,15999.95,0,52580 |
| First new | 10490,4089.293 | 13,7.74,1,1,0,25.56 | 6.44,1.5,1,1,0,11.11 | 286,16,0,5,0,0,0,0 | 359,27,0,19,0,0,0,0 | 46309698,4044706 | 23.27,2701.43,15999.95,0,63636 |
| Old | 11431,3300.648 | 13,7.74,1,1,0,16.59 | 6.67,1.5,1,1,0,9.93 | 286,16,0,5,0,0,0,0 | 358,32,0,21,0,0,0,0 | 51015021,4289066 | 22.64,2714.53,15999.95,0,60556 |
| New | 10825,3480.361 | 13.05,7.74,1,1,0,21.67 | 6.61,1.5,1,1,0,5.91 | 286,17,0,6,0,0,0,0 | 357,32,0,21,0,0,0,0 | 48219972,4096570 | 23.7,2714.65,15999.95,0,59240 |
| Off | 11581,4954.567 | 13.11,7.74,1,1,0,20.04 | 5.94,1.5,1,1,0,8.99 | 286,18,0,7,0,0,0,0 | 360,17,0,14,0,0,0,0 | 50743339,262520 | 23.27,2050.68,15999.95,0,64740 |

SQL columns list reads, writes, transaction starts, commits, rollbacks and ms per request. Cache columns follow the logger order below. The first pair gave +11.6% PHP CPU and −6.4% throughput with collection. Preview p95 rose from 13 to 67 ms. The later off control spent 17.80 CPU seconds in application code alone, above both complete stack intervals. Host variation and different amounts of competing work prevent a reliable whole-container percentage.

| Worker interval | Requests | Application CPU ms | Shutdown CPU ms | Mean shutdown ms/request |
| --- | ---: | ---: | ---: | ---: |
| Old | 583 | 13,226 | 1,927 | 3.31 |
| New | 553 | 13,614 | 1,318 | 2.38 |
| Off | 597 | 17,805 | 6 | 0.01 |

Search and CSV accounted for 1,626 of 1,927 ms of old shutdown CPU. Mean shutdown CPU per request fell 27.9%. Total container CPU fell 2.2% between these two runs. Keep issue 08 open.

### Within-run comparison

To reduce host drift, a temporary read-only test mount selected old, new or disabled measurement with equal probability before each search or export request in one warm stack run. The same FPM pool loaded the extensions in all groups. Signing remained fully instrumented. The test recorded finite variants and worker CPU only. It passed business checks with 19 accepted, 19 confirmed, one duplicate and no reported drops. The random selector was removed after measurement.

| Operation | Mode | Requests | Application CPU total µs | Shutdown CPU total µs | Shutdown p50/95/99 µs |
| --- | --- | ---: | ---: | ---: | --- |
| Search | Old | 46 | 2524176 | 223553 | 4187/9535/19009 |
| Search | New | 52 | 2670660 | 145031 | 2577/3851/4192 |
| Search | Off | 41 | 2057089 | 414 | 10/13/20 |
| Export | Old | 102 | 2054205 | 419412 | 3914/5830/6454 |
| Export | New | 98 | 2076973 | 296019 | 3132/3957/5374 |
| Export | Off | 115 | 2347463 | 1138 | 10/14/22 |

Weighting each group's per-operation means by 139 searches and 315 export requests gives 4.34 / 2.95 / 0.01 ms shutdown CPU per request for old / new / off. This is a 32% reduction in shutdown CPU. Including application time gives 35.11 / 33.38 / 29.53 ms, or about +18.9% and +13.0% versus off. These estimates cover the two competing operations only. The groups include different CSV stages and may include sampled traces. They exclude later cleanup and cannot isolate the cost of loading the extensions. The next useful target is SDK conversion and serialization on the unsampled path. Keep the synchronous failure bounds and independent metric counts.

## Method and coverage

28 December 2026, local PHP 8.5, synthetic recipients, Mailpit. See [operator instructions](telemetry.md), the [load workflow](jmeter.md) and [independent counters](signing-measurements.md). From the repository root run `./characterize.ps1 jmeter -Telemetry off` then substitute `jmeter-cold`, `jmeter-warm`, `jmeter-mixed-cold` and `jmeter-mixed-warm`. For each scenario run off, probe and unavailable (down) in sequence. The last two set 600,000 traces/minute for near-full coverage. This stress setting admits at most one trace every 0.1 ms. The synthetic receiver validates OTLP in the PHP container and retains finite aggregates. Down uses a closed loopback port. Disabled builds omit the optional extensions.

All three smokes and all 21 measured scenarios passed business checks. In each measured run two threads attempted 18 new signings and a duplicate after a separately confirmed control. The duplicate received no additional delivery. Final pending, counted and verified totals were 0, 19 and 19. Public counts converged to 3/4/3/3/3/3. Mixed checks validated authorized results and measured actual overlapping request intervals for both stages. The number of competing operations varies with duration. CPU per completion includes this work. p95 and p99 for 18 or 19 measurements are both the maximum. Differences on a shared workstation cannot establish causation.

Series one started with the client hooks committed in `b7f6597` (initial runs used the same changes in the working tree). Other test builds overlapped some early runs. Review fixes in `6fd9d5e` added receiver CPU metering during this series. The first cold probe includes the receiver in its CPU delta. Repeat runs used those fixes throughout and reversed the mode order for every profile with a threshold crossing. Cold signing alone no longer crossed the thresholds. For mixed traffic the cost and tail results still block closure. A positive throughput delta reflects observed variation, not an expected speedup.

Queue checks, dashboard navigation and correlated iframe timing use separate deterministic scenarios. The high-rate checks compare delivered execution metrics with linked traces and suppressed logs. The recorded children are bounded. During an outage all exports can be lost. An explicit LGTM stop dropped three signals from one CLI execution. After restart Grafana found all three signal types. The local lifecycle suite also covered a stalled receiver, a 503, memory pressure and repeated jobs. One earlier healthy loopback run lost a signal and passed on repeat. No reason for that isolated loss was confirmed.

## Local stack at twelve traces per minute

Run `./characterize.ps1 jmeter-mixed-cold -Telemetry stack` and repeat with `jmeter-mixed-warm`. The two successful runs below compare against the reverse-order off baselines. They are separate observations on the same host. CPU increased by about 20% in both. Several tails still exceeded the threshold. Neither successful run establishes safe enablement.

Both recorded 19 accepted and 19 confirmed including the control, plus one duplicate, with no reported PHP container drops. Grafana returned nine traces per query and 17 / 16 Loki streams respectively. These are query results, not complete traffic counts. LGTM consumed 4,813 / 4,572 CPU ms, peaked at 697,396 / 703,016 KiB and added 1,316 / 1,184 KiB under the temporary data mount. These backend figures span the browser scenario including setup and convergence. The PHP container CPU window is shorter. Loopback traffic includes the backend's internal exchanges.

### Failed attempts

The original log counter could also report zero if Docker failed to read the logs. Interpret zero as no losses reported, not proof of complete delivery. The harness now fails on a log read error. The independent database and Grafana comparisons are unaffected.

- Three initial cold runs passed business checks but failed storage reconciliation. The first did not report separate counts. Subsequent totals were 18/18/1 and 19/18/1. The isolated `node test/telemetry/order.mjs policat-otel-check` test observed only two of three deliberately reordered deltas. Using receipt time for both delta timestamps corrected that test. Mixed runs still reported 18/19/1 cold and 16/19/1 warm. Switching to one cumulative scrape per second yielded the reconciled results above. This does not isolate a single mechanism for every lost point.
- The first warm run with scraping failed at the first export with HTTP 500 and SQLite SQLSTATE 23000. All 19 submit responses succeeded. Eighteen new rows were pending with queued mail, the existing control remained counted and the confirmation batch was skipped. The repeat passed. A [deterministic regression](../.scratch/operational-readiness/issues/02-export-cache.md#resolution) later reproduced this failure mode without telemetry and verified the atomic fix.
- A second independent Windows lifecycle check also lost one signal under concurrent test load and passed on repeat. No deadlines were relaxed. The 150 ms deadline can discard signals during startup or contention.

Throughput and change from the corresponding off run. HTTP/s covers the 75 JMeter samples, excluding background work. CPU is for the PHP container per 18 completions, subtracting measured receiver CPU where available. Peak is the largest PHP request peak in KiB. Tail flags cover p95 and p99 including background checks by phase, Mailpit lag and the end-to-end journey.

| Profile | Pass | Seconds | HTTP/s | Confirmed/s | Errors | Confirmed/s Δ % | CPU Δ % | Peak Δ KiB | Tail flags |
|---|---|---|---|---|---|---|---|---|---|
| mixed-cold-off | yes | 7.688 | 9.76 | 2.34 | 0 | 0 | 0 | 0 | – |
| mixed-cold-stack | yes | 8.375 | 8.96 | 2.15 | 0 | -8.1 | 19.5 | 35 | submit,preview,submit.search,confirm.search,confirm.export |
| mixed-warm-off | yes | 7.682 | 9.76 | 2.34 | 0 | 0 | 0 | 0 | – |
| mixed-warm-stack | yes | 8.185 | 9.16 | 2.2 | 0 | -6 | 19.6 | 53 | preview,submit.export,confirm.export |

Latency in ms, p50 / p95 / p99. Each row has 19 script, page and submission samples, 18 previews and confirmations. Preview uses the PHP timer. Mail measures submission end to Mailpit. End measures submission start to confirmation end. Last is the wait after the final response for observed counter convergence.

| Profile | Script | Page | Submit | Preview | Confirm | Mail | End | Last |
|---|---|---|---|---|---|---|---|---|
| mixed-cold-off | 12/68/68 | 8/74/74 | 134/187/187 | 7/9/9 | 26/64/64 | 2515/2942/2942 | 5702/6143/6143 | 55453 |
| mixed-cold-stack | 11/55/55 | 6/57/57 | 171/246/246 | 11/38/38 | 32/70/70 | 2685/3360/3360 | 6150/6735/6735 | 55641 |
| mixed-warm-off | 5/39/39 | 4/27/27 | 147/193/193 | 7/9/9 | 23/64/64 | 2466/2907/2907 | 5707/6181/6181 | 52438 |
| mixed-warm-stack | 6/46/46 | 6/19/19 | 162/177/177 | 12/29/29 | 29/72/72 | 2561/3067/3067 | 5962/6409/6409 | 49563 |

Mixed traffic. Overlap counts submissions and confirmations with both competitors active. Each competing workflow shows successful checks followed by p50 / p95 / p99 ms. A CSV check spans multiple HTTP requests.

| Profile | Overlap | Submit search | Submit CSV | Confirm search | Confirm CSV |
|---|---|---|---|---|---|
| mixed-cold-off | 17/13 | 74/62/96/117 | 54/82/150/221 | 81/52/68/80 | 62/68/91/112 |
| mixed-cold-stack | 18/18 | 70/66/106/153 | 50/95/171/214 | 77/58/88/97 | 57/77/111/166 |
| mixed-warm-off | 19/17 | 74/61/92/113 | 56/81/111/136 | 79/53/74/95 | 60/70/92/126 |
| mixed-warm-stack | 18/18 | 68/81/98/123 | 48/107/179/251 | 78/57/84/109 | 57/79/120/129 |

Resource windows. PHP container CPU and included test receiver CPU in ms, cgroup lifetime memory peak in KiB, network and loopback RX + TX bytes. The VM figures include unrelated work. Disk I/O is VM-wide KiB. Storage is MySQL data and index growth in KiB. Backend usage is reported separately above.

| Profile | CPU | Receiver | Peak | Network | Loopback | VM CPU % | Used MiB | Disk in/out | Generator CPU s / peak MiB | Storage Δ | Server statements / ms |
|---|---|---|---|---|---|---|---|---|---|---|---|
| mixed-cold-off | 13932 | 0 | 137476 | 51954526 | 264710 | 22.68 | 1941.5 | 0/57856 | 23.02/535.82 | 0 | 11768/3373.414 |
| mixed-cold-stack | 16655 | 0 | 141340 | 49183824 | 4190878 | 23.06 | 2561.51 | 0/56860 | 23.3/492.26 | 0 | 11063/3346.799 |
| mixed-warm-off | 13927 | 0 | 128244 | 51205683 | 258410 | 23.2 | 1925.13 | 0/59960 | 24.24/504.52 | 0 | 11604/3385.101 |
| mixed-warm-stack | 16661 | 0 | 130648 | 48456479 | 4108350 | 23.39 | 2603.72 | 0/56996 | 25.17/535.93 | 0 | 10865/3414.553 |

Independent request measurements. SQL lists reads, writes, transaction starts, commits, rollbacks and elapsed ms per request. Cache lists hits, misses, deletes, tag writes, tag removals, stale versions, creations and invalidations from the Epic 7 logger. The probe column gives total PDO calls and ms then tagged cache calls and ms over the window.

| Profile | Operation | n | SQL | Cache | Peak KiB | Probe |
|---|---|---|---|---|---|---|
| mixed-cold-off | script | 19 | 1.58,0,0,0,0,0.8 | 34,33,0,59,0,0,27,0 | 2483 | – |
| mixed-cold-off | page | 19 | 2.47,0,0,0,0,1.64 | 64,28,0,33,0,0,3,0 | 3422 | – |
| mixed-cold-off | submit | 19 | 13,7.74,1,1,0,18.93 | 286,16,0,5,0,0,0,0 | 3707 | – |
| mixed-cold-off | preview | 18 | 2,0,0,0,0,1.06 | 34,2,0,0,0,0,0,0 | 1090 | – |
| mixed-cold-off | confirm | 18 | 6.61,1.5,1,1,0,5.5 | 359,30,0,18,0,0,0,0 | 2389 | – |
| mixed-cold-off | search | 155 | 35,0,0,0,0,16.36 | 0,0,0,0,0,0,0,0 | 3847 | – |
| mixed-cold-off | export | 348 | 9,1,0.67,0.67,0,5.8 | 0,0,0,0,0,0,0,0 | 3579 | – |
| mixed-cold-stack | script | 19 | 1.58,0,0,0,0,1.05 | 34,33,0,59,0,0,27,0 | 2607 | – |
| mixed-cold-stack | page | 19 | 2.47,0,0,0,0,2.07 | 64,28,0,33,0,0,3,0 | 3532 | – |
| mixed-cold-stack | submit | 19 | 13,7.74,1,1,0,24.67 | 286,16,0,5,0,0,0,0 | 3840 | – |
| mixed-cold-stack | preview | 18 | 2,0,0,0,0,1.2 | 34,2,0,0,0,0,0,0 | 1174 | – |
| mixed-cold-stack | confirm | 18 | 6.61,1.5,1,1,0,7.96 | 359,30,0,24,0,0,0,0 | 2546 | – |
| mixed-cold-stack | search | 147 | 35,0,0,0,0,18.86 | 0,0,0,0,0,0,0,0 | 3882 | – |
| mixed-cold-stack | export | 321 | 9,1,0.67,0.67,0,6.55 | 0,0,0,0,0,0,0,0 | 3655 | – |
| mixed-warm-off | script | 19 | 0,0,0,0,0,0 | 19,0,0,0,0,0,0,0 | 645 | – |
| mixed-warm-off | page | 19 | 0,0,0,0,0,0 | 19,0,0,0,0,0,0,0 | 681 | – |
| mixed-warm-off | submit | 19 | 13,7.74,1,1,0,21.11 | 286,16,0,5,0,0,0,0 | 3707 | – |
| mixed-warm-off | preview | 18 | 2,0,0,0,0,1.03 | 34,2,0,0,0,0,0,0 | 1090 | – |
| mixed-warm-off | confirm | 18 | 6.44,1.5,1,1,0,6.2 | 358,28,0,21,0,0,0,0 | 2389 | – |
| mixed-warm-off | search | 153 | 35,0,0,0,0,16.45 | 0,0,0,0,0,0,0,0 | 3837 | – |
| mixed-warm-off | export | 348 | 9,1,0.67,0.67,0,5.99 | 0,0,0,0,0,0,0,0 | 3579 | – |
| mixed-warm-stack | script | 19 | 0,0,0,0,0,0 | 19,0,0,0,0,0,0,0 | 778 | – |
| mixed-warm-stack | page | 19 | 0,0,0,0,0,0 | 19,0,0,0,0,0,0,0 | 763 | – |
| mixed-warm-stack | submit | 19 | 13.11,7.74,1,1,0,19.28 | 284,20,0,6,0,0,0,0 | 3840 | – |
| mixed-warm-stack | preview | 18 | 2,0,0,0,0,1.24 | 34,2,0,0,0,0,0,0 | 1174 | – |
| mixed-warm-stack | confirm | 18 | 6.67,1.5,1,1,0,8.4 | 358,32,0,24,0,0,0,0 | 2546 | – |
| mixed-warm-stack | search | 146 | 35,0,0,0,0,18.93 | 0,0,0,0,0,0,0,0 | 3890 | – |
| mixed-warm-stack | export | 315 | 9,1,0.67,0.67,0,6.72 | 0,0,0,0,0,0,0,0 | 3688 | – |

## SQLite and Collector regression checks

The [export regression](../.scratch/operational-readiness/issues/02-export-cache.md#resolution) reproduced a conflicting insert with telemetry off. The frontend now uses an atomic SQLite upsert. In a separate cold stack attempt the database confirmed 19, Grafana counted 18 and PHP reported no lost signals. Concurrent builds overlapped that attempt. A separate 16-way test reproduced loss with successful HTTP responses (470 of 480 points counted). Ordering requests before assigning receipt times in `637be02` preserved all 1,440 points over three bursts. The [ordering test](../test/telemetry/order.mjs) also checks three out-of-order events.

Serial runs with the upsert and ordered Collector used the same mixed commands as above. Stack used twelve traces per minute. All passed with zero business errors, 18 new signings, no extra duplicate delivery, zero pending, 19 counted and verified, public totals 3/4/3/3/3/3, and the expected authorized search and CSV results. Each stack run stored 19 accepted, 19 confirmed and one duplicate. Overlap counts submissions and confirmations concurrent with both competing operations. Times are p50/p95/p99 in ms. CPU and memory are container CPU ms and peak KiB. LGTM includes temporary growth in KiB.

| Run | Complete/s | Submit | Confirm | Mail lag | Overlap | PHP CPU, peak | LGTM CPU, peak, growth |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Cold off | 1.99 | 168,193,193 | 28,71,71 | 2604,3262,3262 | 19/18 | 16607,134096 | – |
| Cold stack | 1.98 | 177,196,196 | 39,79,79 | 2694,3387,3387 | 18/18 | 18494,131428 | 5361,708900,1212 |
| Warm off | 2.26 | 155,186,186 | 23,67,67 | 2501,2971,2971 | 19/18 | 14389,127472 | – |
| Warm stack | 1.54 | 250,288,288 | 46,99,99 | 3788,4638,4638 | 19/12 | 23292,134268 | 7312,703740,1484 |
| Warm stack repeat | 1.96 | 187,227,227 | 28,80,80 | 2795,3419,3419 | 19/18 | 18485,134936 | 5626,709128,1140 |
| Warm forced collision off | 1.93 | 169,196,196 | 41,70,70 | 3387,3854,3854 | 19/15 | 16251,128368 | – |

MySQL totals cover the server interval. Request SQL columns give reads/writes per request. Search used 35 reads and no writes. Export averaged nine reads and one write per logged request across its stages. The last two columns show cache hits/misses/tag writes. The logger saw no deletes, tag removals, stale versions, creations or invalidations.

| Run | Statements, server ms | Search/export requests | Submit SQL | Confirm SQL | Submit cache | Confirm cache |
| --- | --- | --- | --- | --- | --- | --- |
| Cold off | 12195,4128.923 | 158/369 | 13/7.74 | 6.72/1.5 | 286/16/5 | 357/34/22 |
| Cold stack | 10798,3761.425 | 143/312 | 13.11/7.74 | 6.61/1.5 | 285/19/7 | 359/30/23 |
| Warm off | 11449,3549.752 | 151/342 | 13.11/7.74 | 6.72/1.5 | 286/18/6 | 359/32/22 |
| Warm stack | 10240,4980.32 | 134/303 | 13/7.74 | 6.06/1.5 | 286/16/5 | 360/19/16 |
| Warm stack repeat | 10636,3884.467 | 141/312 | 13/7.74 | 6.67/1.5 | 286/16/5 | 357/33/23 |
| Warm forced collision off | 11536,4002.175 | 151/348 | 13/7.74 | 6.67/1.5 | 286/16/5 | 357/33/23 |

Cold CPU per completion rose 11.4% with 0.7% throughput loss. Preview p95 rose from 10 to 26 ms. Warm CPU rose 61.9% and throughput fell 31.9%. Repeating warm stack at `d1914e4` against the same off baseline gave +28.5% CPU and −13.4% throughput. Submit p95 rose from 186 to 227 ms on repeat. Both warm comparisons exceed the CPU, throughput and submit tail limits. These totals include unsampled work and variable competing traffic. They cannot isolate the cost of a sampled request. Keep verification open.

## Initial series

Throughput and change from the corresponding off run. HTTP/s covers the 75 JMeter samples, excluding background work. CPU is for the PHP container per 18 completions, subtracting measured receiver CPU where available. Peak is the largest PHP request peak in KiB. Tail flags cover p95 and p99 including background checks by phase, Mailpit lag and the end-to-end journey.

| Profile | Pass | Seconds | HTTP/s | Confirmed/s | Errors | Confirmed/s Δ % | CPU Δ % | Peak Δ KiB | Tail flags |
|---|---|---|---|---|---|---|---|---|---|
| cold-off | yes | 8.595 | 8.73 | 2.09 | 0 | 0 | 0 | 0 | – |
| cold-probe | yes | 9.661 | 7.76 | 1.86 | 0 | -11 | 37.5 | 205 | preview,end |
| cold-down | yes | 7.603 | 9.86 | 2.37 | 0 | 13.4 | 5.4 | 208 | – |
| mixed-cold-off | yes | 8.38 | 8.95 | 2.15 | 0 | 0 | 0 | 0 | – |
| mixed-cold-probe | yes | 9.35 | 8.02 | 1.93 | 0 | -10.2 | 26 | 75 | preview,confirm,submit.search,submit.export,confirm.search,confirm.export |
| mixed-cold-down | yes | 9.419 | 7.96 | 1.91 | 0 | -11.2 | 24.7 | 78 | page,preview,submit.export,confirm.export |
| mixed-warm-off | yes | 8.208 | 9.14 | 2.19 | 0 | 0 | 0 | 0 | – |
| mixed-warm-probe | yes | 8.915 | 8.41 | 2.02 | 0 | -7.8 | 26.9 | 75 | page,submit,preview,submit.search,confirm.export,confirm.search |
| mixed-warm-down | yes | 8.402 | 8.93 | 2.14 | 0 | -2.3 | 18.6 | 78 | preview,submit.search,confirm.search,confirm.export |
| warm-off | yes | 9.599 | 7.81 | 1.88 | 0 | 0 | 0 | 0 | – |
| warm-probe | yes | 7.479 | 10.03 | 2.41 | 0 | 28.2 | -6 | 214 | – |
| warm-down | yes | 7.021 | 10.68 | 2.56 | 0 | 36.2 | -18 | 208 | – |

Latency in ms, p50 / p95 / p99. Each row has 19 script, page and submission samples, 18 previews and confirmations. Preview uses the PHP timer. Mail measures submission end to Mailpit. End measures submission start to confirmation end. Last is the wait after the final response for observed counter convergence.

| Profile | Script | Page | Submit | Preview | Confirm | Mail | End | Last |
|---|---|---|---|---|---|---|---|---|
| cold-off | 5/89/89 | 5/59/59 | 122/167/167 | 8/15/15 | 27/90/90 | 2590/3123/3123 | 5884/6316/6316 | 55749 |
| cold-probe | 10/57/57 | 11/65/65 | 132/174/174 | 23/39/39 | 32/100/100 | 3089/3516/3516 | 7582/8097/8097 | 52893 |
| cold-down | 7/56/56 | 8/45/45 | 113/131/131 | 16/20/20 | 24/66/66 | 2224/2639/2639 | 5552/6024/6024 | 55715 |
| mixed-cold-off | 5/60/60 | 9/62/62 | 148/211/211 | 8/13/13 | 29/73/73 | 2500/3148/3148 | 5941/6516/6516 | 55621 |
| mixed-cold-probe | 6/72/72 | 6/64/64 | 188/231/231 | 17/47/47 | 34/98/98 | 2632/3434/3434 | 6832/7505/7505 | 52841 |
| mixed-cold-down | 6/66/66 | 43/82/82 | 188/251/251 | 14/30/30 | 29/74/74 | 2815/3633/3633 | 6853/7532/7532 | 52541 |
| mixed-warm-off | 13/41/41 | 7/32/32 | 145/186/186 | 8/11/11 | 27/69/69 | 2638/3056/3056 | 6046/6503/6503 | 49482 |
| mixed-warm-probe | 9/51/51 | 9/46/46 | 190/241/241 | 17/57/57 | 41/77/77 | 2697/3406/3406 | 6481/7069/7069 | 49805 |
| mixed-warm-down | 12/43/43 | 12/39/39 | 166/198/198 | 13/43/43 | 27/73/73 | 2756/3263/3263 | 6284/6763/6763 | 49548 |
| warm-off | 6/46/46 | 6/10/10 | 124/171/171 | 10/14/14 | 32/141/141 | 2657/3144/3144 | 7227/7796/7796 | 49852 |
| warm-probe | 5/31/31 | 7/11/11 | 101/135/135 | 17/23/23 | 29/82/82 | 2490/2766/2766 | 5736/6144/6144 | 52578 |
| warm-down | 6/33/33 | 5/10/10 | 105/138/138 | 12/18/18 | 21/76/76 | 2152/2459/2459 | 5333/5791/5791 | 52514 |

Mixed traffic. Overlap counts submissions and confirmations with both competitors active. Each competing workflow shows successful checks followed by p50 / p95 / p99 ms. A CSV check spans multiple HTTP requests.

| Profile | Overlap | Submit search | Submit CSV | Confirm search | Confirm CSV |
|---|---|---|---|---|---|
| mixed-cold-off | 19/18 | 73/75/102/130 | 57/95/130/150 | 74/61/78/100 | 58/79/111/112 |
| mixed-cold-probe | 19/18 | 72/75/109/160 | 50/103/180/197 | 76/62/107/117 | 53/92/141/192 |
| mixed-cold-down | 19/18 | 70/69/119/148 | 50/102/167/208 | 85/59/88/94 | 60/87/108/159 |
| mixed-warm-off | 18/16 | 67/74/108/111 | 49/92/188/204 | 76/60/77/98 | 59/78/96/99 |
| mixed-warm-probe | 19/18 | 70/78/116/185 | 48/113/170/232 | 78/59/98/107 | 53/89/133/183 |
| mixed-warm-down | 17/18 | 69/70/115/136 | 46/93/205/227 | 74/62/97/138 | 54/87/128/176 |

Resource windows. PHP container CPU and included test receiver CPU in ms, cgroup lifetime memory peak in KiB, network and loopback RX + TX bytes. The VM figures include unrelated work. Disk I/O is VM-wide KiB. Storage is MySQL data and index growth in KiB. No persistent OTLP store in this series.

| Profile | CPU | Receiver | Peak | Network | Loopback | VM CPU % | Used MiB | Disk in/out | Generator CPU s / peak MiB | Storage Δ | Server statements / ms |
|---|---|---|---|---|---|---|---|---|---|---|---|
| cold-off | 3689 | – | 134724 | 4488891 | 38360 | 13.37 | 1857.34 | 0/36416 | 22.95/451.34 | 0 | 971/490.345 |
| cold-probe | 5072 | – | 143844 | 4522314 | 1922582 | 22.2 | 2053.03 | 264/197512 | 22.58/485.26 | 0 | 973/643.504 |
| cold-down | 3887 | – | 134560 | 4513482 | 92760 | 16.29 | 2451.92 | 864/193484 | 20.35/475 | 0 | 971/484.237 |
| mixed-cold-off | 15394 | 0 | 130920 | 50040323 | 259760 | 22.3 | 1904.33 | 0/61128 | 25.77/471.98 | 0 | 11437/3814.952 |
| mixed-cold-probe | 20458 | 1068 | 147784 | 48985310 | 12420756 | 23.76 | 1922.97 | 0/60288 | 26.95/479.62 | 0 | 10933/3543.459 |
| mixed-cold-down | 19199 | 0 | 135440 | 51321480 | 603170 | 22.7 | 1917.97 | 0/61092 | 24.51/483.39 | 0 | 11501/3593.305 |
| mixed-warm-off | 14994 | 0 | 127808 | 48087389 | 243110 | 22.49 | 1893.42 | 0/59020 | 26.04/485.76 | 0 | 10886/3694.575 |
| mixed-warm-probe | 20057 | 1025 | 144748 | 48481372 | 12150788 | 24.19 | 1967.48 | 0/62160 | 25.93/523.08 | 0 | 10755/3504.42 |
| mixed-warm-down | 17786 | 0 | 141532 | 47236649 | 552110 | 23.26 | 1938 | 0/61772 | 24.03/509.75 | 0 | 10527/3340.971 |
| warm-off | 3931 | 0 | 136552 | 4202861 | 35720 | 21.8 | 3825.04 | 880/349536 | 29.08/475.19 | 0 | 883/545.854 |
| warm-probe | 3851 | 157 | 147356 | 4194443 | 1728484 | 13.55 | 1899.32 | 0/38024 | 19.92/475.04 | 192 | 881/393.563 |
| warm-down | 3223 | 0 | 131500 | 4193456 | 88160 | 13.69 | 1856.15 | 0/38000 | 19.15/467.45 | 192 | 881/354.341 |

Independent request measurements. SQL lists reads, writes, transaction starts, commits, rollbacks and elapsed ms per request. Cache lists hits, misses, deletes, tag writes, tag removals, stale versions, creations and invalidations from the Epic 7 logger. The probe column gives total PDO calls and ms then tagged cache calls and ms over the window.

| Profile | Operation | n | SQL | Cache | Peak KiB | Probe |
|---|---|---|---|---|---|---|
| cold-off | script | 19 | 1.58,0,0,0,0,1.46 | 31,36,0,59,0,0,27,0 | 2483 | – |
| cold-off | page | 19 | 2.53,0,0,0,0,1.95 | 63,30,0,34,0,0,3,0 | 3422 | – |
| cold-off | submit | 19 | 13.05,7.74,1,1,0,17.65 | 284,19,0,6,0,0,0,0 | 3707 | – |
| cold-off | preview | 18 | 2,0,0,0,0,1.31 | 34,2,0,0,0,0,0,0 | 1090 | – |
| cold-off | confirm | 18 | 6.67,1.5,1,1,0,7.66 | 357,33,0,25,0,0,0,0 | 2389 | – |
| cold-probe | script | 19 | 1.58,0,0,0,0,1.3 | 32,35,0,60,0,0,28,0 | 2622 | – |
| cold-probe | page | 19 | 2.53,0,0,0,0,2.44 | 64,29,0,38,0,1,3,0 | 3555 | – |
| cold-probe | submit | 19 | 13,7.74,1,1,0,22.99 | 286,16,0,5,0,0,0,0 | 3912 | 487/448.1/312/31.42 |
| cold-probe | preview | 18 | 2,0,0,0,0,2.12 | 34,2,0,0,0,0,0,0 | 1247 | 54/36.01/36/4.13 |
| cold-probe | confirm | 18 | 6.72,1.5,1,1,0,8.56 | 357,34,0,25,0,0,0,0 | 2542 | 208/151.23/441/36.47 |
| cold-down | script | 19 | 1.58,0,0,0,0,0.92 | 33,34,0,60,0,0,28,1 | 2611 | – |
| cold-down | page | 19 | 2.53,0,0,0,0,1.56 | 60,33,0,38,0,1,3,0 | 3555 | – |
| cold-down | submit | 19 | 13,7.74,1,1,0,15.67 | 286,16,0,5,0,0,0,0 | 3915 | – |
| cold-down | preview | 18 | 2,0,0,0,0,1.56 | 34,2,0,0,0,0,0,0 | 1250 | – |
| cold-down | confirm | 18 | 6.72,1.5,1,1,0,8.03 | 358,33,0,24,0,0,0,0 | 2609 | – |
| mixed-cold-off | script | 19 | 1.58,0,0,0,0,0.94 | 33,34,0,59,0,0,27,0 | 2483 | – |
| mixed-cold-off | page | 19 | 2.47,0,0,0,0,1.64 | 61,31,0,33,0,0,3,0 | 3422 | – |
| mixed-cold-off | submit | 19 | 13.05,7.74,1,1,0,18.01 | 286,17,0,6,0,0,0,0 | 3707 | – |
| mixed-cold-off | preview | 18 | 2,0,0,0,0,1.18 | 34,2,0,0,0,0,0,0 | 1090 | – |
| mixed-cold-off | confirm | 18 | 6.72,1.5,1,1,0,6.75 | 359,32,0,25,0,0,0,0 | 2389 | – |
| mixed-cold-off | search | 147 | 35,0,0,0,0,19.67 | 0,0,0,0,0,0,0,0 | 3837 | – |
| mixed-cold-off | export | 345 | 9,1,0.67,0.67,0,6.77 | 0,0,0,0,0,0,0,0 | 3572 | – |
| mixed-cold-probe | script | 19 | 1.58,0,0,0,0,0.91 | 34,33,0,59,0,0,27,0 | 2622 | – |
| mixed-cold-probe | page | 19 | 2.47,0,0,0,0,3.87 | 64,28,0,33,0,0,3,0 | 3555 | – |
| mixed-cold-probe | submit | 19 | 13.11,7.74,1,1,0,25.74 | 285,19,0,7,0,0,0,0 | 3912 | 489/583.58/318/21.98 |
| mixed-cold-probe | preview | 18 | 2,0,0,0,0,1.24 | 34,2,0,0,0,0,0,0 | 1247 | 54/21.13/36/2.52 |
| mixed-cold-probe | confirm | 18 | 6.61,1.5,1,1,0,13.22 | 358,31,0,20,0,0,0,0 | 2542 | 206/235.36/429/102.65 |
| mixed-cold-probe | search | 148 | 35,0,0,0,0,21.92 | 0,0,0,0,0,0,0,0 | 3910 | 5328/3140.11/0/0 |
| mixed-cold-probe | export | 309 | 9,1,0.67,0.67,0,7 | 0,0,0,0,0,0,0,0 | 3751 | 4635/2417.95/0/0 |
| mixed-cold-down | script | 19 | 1.58,0,0,0,0,2.7 | 34,33,0,59,0,0,27,0 | 2626 | – |
| mixed-cold-down | page | 19 | 2.47,0,0,0,0,1.69 | 64,28,0,33,0,0,3,0 | 3558 | – |
| mixed-cold-down | submit | 19 | 13,7.74,1,1,0,23.49 | 286,16,0,5,0,0,0,0 | 3915 | – |
| mixed-cold-down | preview | 18 | 2,0,0,0,0,1.31 | 34,2,0,0,0,0,0,0 | 1250 | – |
| mixed-cold-down | confirm | 18 | 6.67,1.5,1,1,0,7.2 | 357,33,0,19,0,0,0,0 | 2609 | – |
| mixed-cold-down | search | 155 | 35,0,0,0,0,19.22 | 0,0,0,0,0,0,0,0 | 3887 | – |
| mixed-cold-down | export | 330 | 9,1,0.67,0.67,0,6.57 | 0,0,0,0,0,0,0,0 | 3676 | – |
| mixed-warm-off | script | 19 | 0,0,0,0,0,0 | 19,0,0,0,0,0,0,0 | 645 | – |
| mixed-warm-off | page | 19 | 0,0,0,0,0,0 | 19,0,0,0,0,0,0,0 | 681 | – |
| mixed-warm-off | submit | 19 | 13,7.74,1,1,0,20.15 | 286,16,0,5,0,0,0,0 | 3707 | – |
| mixed-warm-off | preview | 18 | 2,0,0,0,0,1.23 | 34,2,0,0,0,0,0,0 | 1090 | – |
| mixed-warm-off | confirm | 18 | 6.56,1.5,1,1,0,6.1 | 359,29,0,22,0,0,0,0 | 2389 | – |
| mixed-warm-off | search | 143 | 35,0,0,0,0,18.76 | 0,0,0,0,0,0,0,0 | 3837 | – |
| mixed-warm-off | export | 324 | 9,1,0.67,0.67,0,6.51 | 0,0,0,0,0,0,0,0 | 3587 | – |
| mixed-warm-probe | script | 19 | 0,0,0,0,0,0 | 19,0,0,0,0,0,0,0 | 786 | – |
| mixed-warm-probe | page | 19 | 0,0,0,0,0,0 | 19,0,0,0,0,0,0,0 | 771 | – |
| mixed-warm-probe | submit | 19 | 13,7.74,1,1,0,17.29 | 286,16,0,5,0,0,0,0 | 3912 | 487/411.67/312/22.61 |
| mixed-warm-probe | preview | 18 | 2,0,0,0,0,1.31 | 34,2,0,0,0,0,0,0 | 1247 | 54/22.23/36/2.68 |
| mixed-warm-probe | confirm | 18 | 6.67,1.5,1,1,0,12.93 | 358,32,0,23,0,0,0,0 | 2542 | 207/230.31/436/31.63 |
| mixed-warm-probe | search | 148 | 35,0,0,0,0,19.72 | 0,0,0,0,0,0,0,0 | 3886 | 5328/2815.86/0/0 |
| mixed-warm-probe | export | 303 | 9,1,0.67,0.67,0,7.68 | 0,0,0,0,0,0,0,0 | 3687 | 4545/2482.5/0/0 |
| mixed-warm-down | script | 19 | 0,0,0,0,0,0 | 19,0,0,0,0,0,0,0 | 789 | – |
| mixed-warm-down | page | 19 | 0,0,0,0,0,0 | 19,0,0,0,0,0,0,0 | 773 | – |
| mixed-warm-down | submit | 19 | 13,7.74,1,1,0,18.2 | 286,16,0,5,0,0,0,0 | 3915 | – |
| mixed-warm-down | preview | 18 | 2,0,0,0,0,1.31 | 34,2,0,0,0,0,0,0 | 1250 | – |
| mixed-warm-down | confirm | 18 | 6.61,1.5,1,1,0,9.89 | 359,30,0,23,0,0,0,0 | 2609 | – |
| mixed-warm-down | search | 143 | 35,0,0,0,0,19.39 | 0,0,0,0,0,0,0,0 | 3887 | – |
| mixed-warm-down | export | 300 | 9,1,0.67,0.67,0,6.73 | 0,0,0,0,0,0,0,0 | 3676 | – |
| warm-off | script | 19 | 0,0,0,0,0,0 | 19,0,0,0,0,0,0,0 | 645 | – |
| warm-off | page | 19 | 0,0,0,0,0,0 | 19,0,0,0,0,0,0,0 | 681 | – |
| warm-off | submit | 19 | 13,7.74,1,1,0,19.83 | 286,16,0,5,0,0,0,0 | 3698 | – |
| warm-off | preview | 18 | 2,0,0,0,0,1.56 | 34,2,0,0,0,0,0,0 | 1090 | – |
| warm-off | confirm | 18 | 6.72,1.5,1,1,0,9.23 | 357,34,0,28,0,0,0,0 | 2389 | – |
| warm-probe | script | 19 | 0,0,0,0,0,0 | 19,0,0,0,0,0,0,0 | 786 | – |
| warm-probe | page | 19 | 0,0,0,0,0,0 | 19,0,0,0,0,0,0,0 | 771 | – |
| warm-probe | submit | 19 | 13.05,7.74,1,1,0,13.91 | 286,17,0,6,0,0,0,0 | 3912 | 488/273.59/315/20.05 |
| warm-probe | preview | 18 | 2,0,0,0,0,1.37 | 34,2,0,0,0,0,0,0 | 1247 | 54/23.28/36/2.6 |
| warm-probe | confirm | 18 | 6.67,1.5,1,1,0,7.76 | 358,32,0,25,0,0,0,0 | 2546 | 207/138.55/440/32.66 |
| warm-down | script | 19 | 0,0,0,0,0,0 | 19,0,0,0,0,0,0,0 | 789 | – |
| warm-down | page | 19 | 0,0,0,0,0,0 | 19,0,0,0,0,0,0,0 | 773 | – |
| warm-down | submit | 19 | 13.11,7.74,1,1,0,16.16 | 284,20,0,6,0,0,0,0 | 3906 | – |
| warm-down | preview | 18 | 2,0,0,0,0,1.16 | 34,2,0,0,0,0,0,0 | 1250 | – |
| warm-down | confirm | 18 | 6.61,1.5,1,1,0,5.89 | 358,31,0,24,0,0,0,0 | 2609 | – |

Received batches including setup and controls. Each cell shows metrics / traces / logs. Successful requests can be denied a trace by the shared budget. Unavailable runs lose all signals, with no replay.

| Profile | Frontend | Widget | CLI |
|---|---|---|---|
| cold-probe | 113/112/112 | 230/188/188 | 3/3/3 |
| mixed-cold-probe | 570/562/562 | 230/198/198 | 3/3/3 |
| mixed-warm-probe | 564/560/560 | 248/216/216 | 3/3/3 |
| warm-probe | 112/107/107 | 254/216/216 | 3/3/3 |

## Reverse-order repeats

Throughput and change from the corresponding off run. HTTP/s covers the 75 JMeter samples, excluding background work. CPU is for the PHP container per 18 completions, subtracting measured receiver CPU where available. Peak is the largest PHP request peak in KiB. Tail flags cover p95 and p99 including background checks by phase, Mailpit lag and the end-to-end journey.

| Profile | Pass | Seconds | HTTP/s | Confirmed/s | Errors | Confirmed/s Δ % | CPU Δ % | Peak Δ KiB | Tail flags |
|---|---|---|---|---|---|---|---|---|---|
| cold-off | yes | 6.587 | 11.39 | 2.73 | 0 | 0 | 0 | 0 | – |
| cold-probe | yes | 6.441 | 11.64 | 2.79 | 0 | 2.2 | 14.5 | 205 | – |
| cold-down | yes | 6.434 | 11.66 | 2.8 | 0 | 2.6 | 22.7 | 199 | – |
| mixed-cold-off | yes | 7.688 | 9.76 | 2.34 | 0 | 0 | 0 | 0 | – |
| mixed-cold-probe | yes | 9.288 | 8.07 | 1.94 | 0 | -17.1 | 38.5 | 65 | preview,confirm,submit.search,confirm.search,confirm.export,mail,end |
| mixed-cold-down | yes | 8.44 | 8.89 | 2.13 | 0 | -9 | 27.6 | 68 | preview,confirm.search,confirm.export |
| mixed-warm-off | yes | 7.682 | 9.76 | 2.34 | 0 | 0 | 0 | 0 | – |
| mixed-warm-probe | yes | 8.365 | 8.97 | 2.15 | 0 | -8.1 | 25.5 | 75 | page,preview,submit.export,confirm.search,confirm.export |
| mixed-warm-down | yes | 8.346 | 8.99 | 2.16 | 0 | -7.7 | 27 | 78 | script,page,preview,submit.search,submit.export,confirm.export,confirm.search |

Latency in ms, p50 / p95 / p99. Each row has 19 script, page and submission samples, 18 previews and confirmations. Preview uses the PHP timer. Mail measures submission end to Mailpit. End measures submission start to confirmation end. Last is the wait after the final response for observed counter convergence.

| Profile | Script | Page | Submit | Preview | Confirm | Mail | End | Last |
|---|---|---|---|---|---|---|---|---|
| cold-off | 5/52/52 | 4/49/49 | 99/123/123 | 6/9/9 | 19/56/56 | 2270/2579/2579 | 4922/5272/5272 | 55426 |
| cold-probe | 8/48/48 | 6/45/45 | 92/116/116 | 13/19/19 | 22/57/57 | 2132/2419/2419 | 4808/5172/5172 | 55575 |
| cold-down | 5/52/52 | 4/47/47 | 96/134/134 | 11/17/17 | 21/56/56 | 2220/2563/2563 | 4764/5127/5127 | 55521 |
| mixed-cold-off | 12/68/68 | 8/74/74 | 134/187/187 | 7/9/9 | 26/64/64 | 2515/2942/2942 | 5702/6143/6143 | 55453 |
| mixed-cold-probe | 10/67/67 | 8/58/58 | 201/217/217 | 15/38/38 | 43/77/77 | 2830/3685/3685 | 6892/7572/7572 | 52612 |
| mixed-cold-down | 28/63/63 | 6/77/77 | 181/200/200 | 15/38/38 | 25/69/69 | 2639/3324/3324 | 6041/6666/6666 | 55643 |
| mixed-warm-off | 5/39/39 | 4/27/27 | 147/193/193 | 7/9/9 | 23/64/64 | 2466/2907/2907 | 5707/6181/6181 | 52438 |
| mixed-warm-probe | 12/48/48 | 8/50/50 | 169/209/209 | 16/66/66 | 54/76/76 | 2690/3247/3247 | 6178/6675/6675 | 49606 |
| mixed-warm-down | 13/50/50 | 9/54/54 | 151/222/222 | 14/51/51 | 29/70/70 | 2751/3264/3264 | 6212/6764/6764 | 49514 |

Mixed traffic. Overlap counts submissions and confirmations with both competitors active. Each competing workflow shows successful checks followed by p50 / p95 / p99 ms. A CSV check spans multiple HTTP requests.

| Profile | Overlap | Submit search | Submit CSV | Confirm search | Confirm CSV |
|---|---|---|---|---|---|
| mixed-cold-off | 17/13 | 74/62/96/117 | 54/82/150/221 | 81/52/68/80 | 62/68/91/112 |
| mixed-cold-probe | 19/18 | 71/73/109/163 | 49/100/180/190 | 86/56/93/147 | 59/84/119/183 |
| mixed-cold-down | 19/18 | 70/74/110/132 | 48/107/173/211 | 79/56/76/99 | 56/80/115/124 |
| mixed-warm-off | 19/17 | 74/61/92/113 | 56/81/111/136 | 79/53/74/95 | 60/70/92/126 |
| mixed-warm-probe | 18/18 | 68/68/109/126 | 45/101/188/237 | 76/58/99/105 | 53/87/137/168 |
| mixed-warm-down | 16/18 | 69/69/111/130 | 47/100/209/227 | 77/58/94/105 | 55/80/139/155 |

Resource windows. PHP container CPU and included test receiver CPU in ms, cgroup lifetime memory peak in KiB, network and loopback RX + TX bytes. The VM figures include unrelated work. Disk I/O is VM-wide KiB. Storage is MySQL data and index growth in KiB. No persistent OTLP store in this series.

| Profile | CPU | Receiver | Peak | Network | Loopback | VM CPU % | Used MiB | Disk in/out | Generator CPU s / peak MiB | Storage Δ | Server statements / ms |
|---|---|---|---|---|---|---|---|---|---|---|---|
| cold-off | 2770 | 0 | 127524 | 4514072 | 38360 | 13.5 | 1872.24 | 0/28972 | 17/507.5 | 192 | 970/356.255 |
| cold-probe | 3307 | 134 | 143728 | 4491726 | 1938036 | 13.19 | 1907.61 | 0/37876 | 15.78/513.3 | 192 | 973/333.724 |
| cold-down | 3400 | 0 | 137060 | 4489974 | 93560 | 13.86 | 1881.95 | 0/33644 | 16.69/521.2 | 192 | 971/402.49 |
| mixed-cold-off | 13932 | 0 | 137476 | 51954526 | 264710 | 22.68 | 1941.5 | 0/57856 | 23.02/535.82 | 0 | 11768/3373.414 |
| mixed-cold-probe | 20348 | 1051 | 147468 | 51565893 | 12907464 | 23.32 | 1932.73 | 0/61440 | 24.74/492.26 | 0 | 11481/3450.605 |
| mixed-cold-down | 17782 | 0 | 141440 | 49316052 | 576410 | 23.5 | 1929.55 | 0/60520 | 24.49/516.7 | 0 | 11001/3285.713 |
| mixed-warm-off | 13927 | 0 | 128244 | 51205683 | 258410 | 23.2 | 1925.13 | 0/59960 | 24.24/504.52 | 0 | 11604/3385.101 |
| mixed-warm-probe | 18437 | 962 | 151220 | 47248420 | 11781612 | 23.37 | 1961 | 0/57604 | 23.13/532.62 | 0 | 10474/3125.659 |
| mixed-warm-down | 17684 | 0 | 131812 | 48131102 | 561160 | 23.59 | 1950.35 | 0/57612 | 24.38/533.49 | 0 | 10728/3268.225 |

Independent request measurements. SQL lists reads, writes, transaction starts, commits, rollbacks and elapsed ms per request. Cache lists hits, misses, deletes, tag writes, tag removals, stale versions, creations and invalidations from the Epic 7 logger. The probe column gives total PDO calls and ms then tagged cache calls and ms over the window.

| Profile | Operation | n | SQL | Cache | Peak KiB | Probe |
|---|---|---|---|---|---|---|
| cold-off | script | 19 | 1.58,0,0,0,0,1.06 | 31,36,0,60,0,0,28,1 | 2483 | – |
| cold-off | page | 19 | 2.53,0,0,0,0,2.06 | 64,29,0,38,0,1,3,0 | 3422 | – |
| cold-off | submit | 19 | 13,7.74,1,1,0,15.16 | 286,16,0,5,0,0,0,0 | 3707 | – |
| cold-off | preview | 18 | 2,0,0,0,0,1 | 34,2,0,0,0,0,0,0 | 1090 | – |
| cold-off | confirm | 18 | 6.67,1.5,1,1,0,5.29 | 357,33,0,25,0,0,0,0 | 2389 | – |
| cold-probe | script | 19 | 1.58,0,0,0,0,1.06 | 31,36,0,59,0,0,27,0 | 2622 | – |
| cold-probe | page | 19 | 2.53,0,0,0,0,1.78 | 63,30,0,34,0,0,3,0 | 3555 | – |
| cold-probe | submit | 19 | 13.11,7.74,1,1,0,14.09 | 285,19,0,7,0,0,0,0 | 3912 | 489/278.66/318/25.23 |
| cold-probe | preview | 18 | 2,0,0,0,0,1.07 | 34,2,0,0,0,0,0,0 | 1247 | 54/18.21/36/2.06 |
| cold-probe | confirm | 18 | 6.72,1.5,1,1,0,5.68 | 357,34,0,23,0,0,0,0 | 2546 | 208/100.27/437/22.21 |
| cold-down | script | 19 | 1.58,0,0,0,0,0.96 | 33,34,0,60,0,0,28,0 | 2626 | – |
| cold-down | page | 19 | 2.53,0,0,0,0,1.72 | 61,32,0,34,0,0,4,0 | 3563 | – |
| cold-down | submit | 19 | 13,7.74,1,1,0,14.59 | 286,16,0,5,0,0,0,0 | 3906 | – |
| cold-down | preview | 18 | 2,0,0,0,0,1.1 | 34,2,0,0,0,0,0,0 | 1250 | – |
| cold-down | confirm | 18 | 6.72,1.5,1,1,0,5.44 | 357,34,0,26,0,0,0,0 | 2609 | – |
| mixed-cold-off | script | 19 | 1.58,0,0,0,0,0.8 | 34,33,0,59,0,0,27,0 | 2483 | – |
| mixed-cold-off | page | 19 | 2.47,0,0,0,0,1.64 | 64,28,0,33,0,0,3,0 | 3422 | – |
| mixed-cold-off | submit | 19 | 13,7.74,1,1,0,18.93 | 286,16,0,5,0,0,0,0 | 3707 | – |
| mixed-cold-off | preview | 18 | 2,0,0,0,0,1.06 | 34,2,0,0,0,0,0,0 | 1090 | – |
| mixed-cold-off | confirm | 18 | 6.61,1.5,1,1,0,5.5 | 359,30,0,18,0,0,0,0 | 2389 | – |
| mixed-cold-off | search | 155 | 35,0,0,0,0,16.36 | 0,0,0,0,0,0,0,0 | 3847 | – |
| mixed-cold-off | export | 348 | 9,1,0.67,0.67,0,5.8 | 0,0,0,0,0,0,0,0 | 3579 | – |
| mixed-cold-probe | script | 19 | 1.58,0,0,0,0,0.86 | 34,33,0,59,0,0,27,0 | 2622 | – |
| mixed-cold-probe | page | 19 | 2.47,0,0,0,0,2.73 | 63,29,0,33,0,0,3,0 | 3555 | – |
| mixed-cold-probe | submit | 19 | 13,7.74,1,1,0,22.82 | 286,16,0,5,0,0,0,0 | 3912 | 487/443.57/312/24.39 |
| mixed-cold-probe | preview | 18 | 2,0,0,0,0,1.14 | 34,2,0,0,0,0,0,0 | 1247 | 54/19.45/36/2.3 |
| mixed-cold-probe | confirm | 18 | 6.61,1.5,1,1,0,9.16 | 358,31,0,22,0,0,0,0 | 2542 | 206/162.67/433/73.7 |
| mixed-cold-probe | search | 157 | 35,0,0,0,0,22.19 | 0,0,0,0,0,0,0,0 | 3881 | 5652/3380.6/0/0 |
| mixed-cold-probe | export | 324 | 9,1,0.67,0.67,0,6.78 | 0,0,0,0,0,0,0,0 | 3692 | 4860/2418.03/0/0 |
| mixed-cold-down | script | 19 | 1.58,0,0,0,0,1.16 | 34,33,0,59,0,0,27,0 | 2626 | – |
| mixed-cold-down | page | 19 | 2.47,0,0,0,0,1.78 | 64,28,0,33,0,0,3,0 | 3558 | – |
| mixed-cold-down | submit | 19 | 13,7.74,1,1,0,25.01 | 286,16,0,5,0,0,0,0 | 3915 | – |
| mixed-cold-down | preview | 18 | 2,0,0,0,0,1.23 | 34,2,0,0,0,0,0,0 | 1250 | – |
| mixed-cold-down | confirm | 18 | 6.72,1.5,1,1,0,7.61 | 357,34,0,20,0,0,0,0 | 2609 | – |
| mixed-cold-down | search | 149 | 35,0,0,0,0,19.92 | 0,0,0,0,0,0,0,0 | 3887 | – |
| mixed-cold-down | export | 312 | 9,1,0.67,0.67,0,6.47 | 0,0,0,0,0,0,0,0 | 3676 | – |
| mixed-warm-off | script | 19 | 0,0,0,0,0,0 | 19,0,0,0,0,0,0,0 | 645 | – |
| mixed-warm-off | page | 19 | 0,0,0,0,0,0 | 19,0,0,0,0,0,0,0 | 681 | – |
| mixed-warm-off | submit | 19 | 13,7.74,1,1,0,21.11 | 286,16,0,5,0,0,0,0 | 3707 | – |
| mixed-warm-off | preview | 18 | 2,0,0,0,0,1.03 | 34,2,0,0,0,0,0,0 | 1090 | – |
| mixed-warm-off | confirm | 18 | 6.44,1.5,1,1,0,6.2 | 358,28,0,21,0,0,0,0 | 2389 | – |
| mixed-warm-off | search | 153 | 35,0,0,0,0,16.45 | 0,0,0,0,0,0,0,0 | 3837 | – |
| mixed-warm-off | export | 348 | 9,1,0.67,0.67,0,5.99 | 0,0,0,0,0,0,0,0 | 3579 | – |
| mixed-warm-probe | script | 19 | 0,0,0,0,0,0 | 19,0,0,0,0,0,0,0 | 786 | – |
| mixed-warm-probe | page | 19 | 0,0,0,0,0,0 | 19,0,0,0,0,0,0,0 | 771 | – |
| mixed-warm-probe | submit | 19 | 13,7.74,1,1,0,18.44 | 286,16,0,5,0,0,0,0 | 3912 | 487/396.96/312/23.23 |
| mixed-warm-probe | preview | 18 | 2,0,0,0,0,2.1 | 34,2,0,0,0,0,0,0 | 1247 | 54/36.7/36/2.31 |
| mixed-warm-probe | confirm | 18 | 6.67,1.5,1,1,0,10.2 | 358,32,0,22,0,0,0,0 | 2546 | 207/181.48/434/26.64 |
| mixed-warm-probe | search | 144 | 35,0,0,0,0,18.55 | 0,0,0,0,0,0,0,0 | 3886 | 5184/2577.8/0/0 |
| mixed-warm-probe | export | 294 | 9,1,0.67,0.67,0,6.34 | 0,0,0,0,0,0,0,0 | 3687 | 4410/2073.05/0/0 |
| mixed-warm-down | script | 19 | 0,0,0,0,0,0 | 19,0,0,0,0,0,0,0 | 789 | – |
| mixed-warm-down | page | 19 | 0,0,0,0,0,0 | 19,0,0,0,0,0,0,0 | 773 | – |
| mixed-warm-down | submit | 19 | 13.11,7.74,1,1,0,22.14 | 286,18,0,6,0,0,0,0 | 3915 | – |
| mixed-warm-down | preview | 18 | 2,0,0,0,0,1.23 | 34,2,0,0,0,0,0,0 | 1250 | – |
| mixed-warm-down | confirm | 18 | 6.67,1.5,1,1,0,6.6 | 357,33,0,21,0,0,0,0 | 2609 | – |
| mixed-warm-down | search | 146 | 35,0,0,0,0,19.33 | 0,0,0,0,0,0,0,0 | 3886 | – |
| mixed-warm-down | export | 306 | 9,1,0.67,0.67,0,7.22 | 0,0,0,0,0,0,0,0 | 3687 | – |

Received batches including setup and controls. Each cell shows metrics / traces / logs. Successful requests can be denied a trace by the shared budget. Unavailable runs lose all signals, with no replay.

| Profile | Frontend | Widget | CLI |
|---|---|---|---|
| cold-probe | 112/110/110 | 236/196/196 | 3/3/3 |
| mixed-cold-probe | 592/581/581 | 231/199/199 | 3/3/3 |
| mixed-warm-probe | 549/538/538 | 248/216/216 | 3/3/3 |
