# Signing baseline for Epic 7

The two runs of each profile show how much simultaneous search and export
affected signing. Bars show median submission latency. The line shows p95,
which equals the slowest submission in these bursts. Each pair is ordered by
run number. See the [complete measurements](#results-on-28-december-2026).

```mermaid
xychart-beta
    title "Submission latency with and without competing work"
    x-axis ["Cold 1", "Cold 2", "Warm 1", "Warm 2", "Mixed cold 1", "Mixed cold 2", "Mixed warm 1", "Mixed warm 2"]
    y-axis "Milliseconds" 0 --> 210
    bar [92, 88, 90, 96, 156, 149, 138, 148]
    line [122, 119, 113, 112, 175, 197, 175, 163]
```

## Reproduction

Use PowerShell 7 on an idle Docker host with the [local prerequisites](local-development.md).
Run from the repository root. Keep each attempt's aggregate output locally, including failures.

```powershell
./characterize.ps1 -Scenario jmeter
if ($LASTEXITCODE) { throw 'Smoke check failed' }
foreach ($series in 1,2) {
    foreach ($profile in 'cold','warm','mixed-cold','mixed-warm') {
        ./characterize.ps1 -Scenario "jmeter-$profile"
        if ($LASTEXITCODE) { throw "Inspect series $series profile $profile" }
    }
}
```

Each invocation installs schema 4 on MySQL 8.4 with PHP 8.5 FPM.
PHP has two CPUs and 768 MiB, MySQL two CPUs and 1 GiB.
Other services share the Docker VM. The portless internal network uses Mailpit.
The [smoke check](jmeter.md) probes both stress controllers and checks the response for a stress code.

Run two JMeter threads through the [six English forms](signing-measurements.md#fixed-work)
three times each. The last submission silently repeats the already verified typical supporter.
The competing sessions and 19 extra rows across five widgets in two other campaigns
exist even when idle. In mixed profiles one manager continuously checks 12 filtered
participants and a widget owner downloads and checks one verified subscriber per CSV.
The two competitors restart for confirmation. Overlap requires positive time shared by
all three PHP requests. These static campaigns establish contention only.

Rotate the application file tag cache after setup. Warm profiles then load each script
and page twice. Leave OPcache, SQLite, OS and database buffers alone.
There is no gateway cache in these profiles. Every measured script and form request
must have a PHP event. A hit inside PHP can still avoid SQL.

## Reading the results

```mermaid
sequenceDiagram
    participant J as JMeter
    participant W as Widget
    participant Q as Database queue
    participant M as Mailpit
    participant N as Node
    J->>W: 19 submissions including the verified duplicate
    W->>Q: 18 pending signings and 18 messages
    W-->>J: 19 successful responses
    Q->>M: CLI worker delivers 18 confirmations
    N->>M: Match each recipient and subject
    N->>W: Preview 18 links
    J->>W: Confirm 18 signings by POST
    W-->>J: 18 successes, end of timing window
    N->>W: Poll six public totals until they sum to 19
```

The window runs from first script start to last confirmation response.
It includes two database checks between batches, queue scheduling, the real CLI worker,
Mailpit polling, 18 sequential Node previews and the second JVM launch.
Rates use 75 JMeter samples and 18 new confirmations. Preview timings cover PHP only.
Mail lag starts at submission response and ends at Mailpit creation. Completion starts
at submission start and ends at confirmation response. Both exclude the duplicate.
Counter delay measures the last confirmation response to observing all six totals,
including final checks and polling every three seconds. It cannot date an individual commit.

Use the [instrumentation boundaries](signing-measurements.md#instrumentation-and-limits).
Schema size sums current MySQL data and index allocation estimates with session statistics
expiry disabled. It includes competitor writes and excludes logs, files and free space.
It cannot attribute physical growth to a single signing. Linux statistics include the
generator. Its CPU delta and lifetime memory peak cover Node, Chromium and JMeter.
No Windows host, per-service disk or uninstrumented control measurements are available.

## Experiment rules

Before a change, record the operation, suspected cause, expected savings, maximum
acceptable write, storage, memory and latency costs and how to revert it.
Change one variable. Alternate baseline and candidate under the same limits and fixed
work. Compare both repetitions in each profile, including tails, overlap, delivery,
counter delay, SQL, cache and resources. Require matching identities, permissions,
counts and mail outcomes. Keep failures with their [durable evidence](signing-failures.md)
outside timing comparisons. Repeat compromised pairs. Revert when gains do not exceed
run variation or any correctness or cost check fails. Short bursts cannot predict capacity.

## Results on 28 December 2026

Revision `4403415` plus the measurement changes in this commit, Docker Engine 29.10.2,
21 virtual CPUs and 16,000 MiB. Smoke passed. Both series completed without failed or
skipped samples. Each run went from 0/1/1 to 18/1/1 to 0/19/19 pending/counted/verified.
Each new supporter had one queued message before delivery and one matching confirmation
in Mailpit. The duplicate had no extra message. The three remaining queue links belonged
to the email action, consistent with target mail queued by confirmation. Target delivery
is outside the window. Public totals reached 3/4/3/3/3/3.

Mixed submission medians were 138–156 ms against 88–96 ms alone. The extra SQL time
explains only part of the gap. Search took 35 reads per request. Generator CPU also
increased. Retain the baseline pending query and profiling evidence. No index or cache
change follows from this comparison alone.

Times in ms show median and maximum. At 18 or 19 samples both p95 and p99 equal the maximum. The counter column is one observation per run.

| Run | Seconds | HTTP/s | Verified/s | Script | Form | Submit | Preview PHP | Confirm | Mail lag | Completion | Counter |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| cold 1 | 7.098 | 10.57 | 2.54 | 3/60 | 4/55 | 92/122 | 7/11 | 20/66 | 2121/2418 | 5246/5673 | 55447 |
| warm 1 | 7.144 | 10.5 | 2.52 | 3/30 | 3/5 | 90/113 | 6/16 | 20/56 | 3046/3196 | 5637/6004 | 52445 |
| mixed-cold 1 | 7.837 | 9.57 | 2.3 | 4/53 | 4/46 | 156/175 | 7/11 | 24/61 | 2392/2911 | 5820/6296 | 55448 |
| mixed-warm 1 | 7.578 | 9.9 | 2.38 | 4/33 | 4/21 | 138/175 | 8/13 | 22/73 | 2437/2800 | 5649/6103 | 52462 |
| cold 2 | 6.29 | 11.92 | 2.86 | 4/46 | 4/48 | 88/119 | 6/9 | 18/55 | 2112/2340 | 4713/5078 | 55410 |
| warm 2 | 6.226 | 12.05 | 2.89 | 4/34 | 3/5 | 96/112 | 7/11 | 17/55 | 2105/2306 | 4724/5102 | 52408 |
| mixed-cold 2 | 7.663 | 9.79 | 2.35 | 4/50 | 4/72 | 149/197 | 8/11 | 23/65 | 2337/2890 | 5697/6239 | 55460 |
| mixed-warm 2 | 7.49 | 10.01 | 2.4 | 4/34 | 4/5 | 148/163 | 8/11 | 20/63 | 2399/2799 | 5665/6124 | 52459 |

Cache start shows files and warm-up hits. VM figures give busy CPU %, used and total MiB, disk input and output KiB. Generator figures give CPU seconds and peak MiB. Schema figures give initial, final and additional KiB.

| Run | Cache start | VM | Generator | Schema |
| --- | --- | --- | --- | --- |
| cold 1 | 0/0 | 12.89/1842.82/15999.95/0/38460 | 19.31/469.95 | 3968/4160/192 |
| warm 1 | 79/84 | 10.92/1821.54/15999.95/0/40064 | 15.8/468.86 | 3968/3968/0 |
| mixed-cold 1 | 0/0 | 22.53/1897.76/15999.95/0/60620 | 23.61/533.27 | 3968/3968/0 |
| mixed-warm 1 | 79/84 | 22.5/1901.71/15999.95/0/56988 | 22.87/527.43 | 3968/3968/0 |
| cold 2 | 0/0 | 12.65/1821.61/15999.95/0/34744 | 15.73/462 | 3968/3968/0 |
| warm 2 | 79/84 | 12.55/1819.76/15999.95/0/33720 | 15.34/511.33 | 3968/3968/0 |
| mixed-cold 2 | 0/0 | 22.27/1881.84/15999.95/0/60604 | 22.58/527.9 | 3968/3968/0 |
| mixed-warm 2 | 79/84 | 22.24/1869.79/15999.95/0/59308 | 22.41/498.5 | 3968/3968/0 |

Overlap counts signing requests concurrent with both competitors in that phase. Competitor times include result checks and all requests per file.

| Run | Phase | Overlap | Operation | Completed | ms p50/95/99 |
| --- | --- | --- | --- | --- | --- |
| mixed-cold 1 | submit | 19 | search | 75 | 60/93/105 |
| mixed-cold 1 | submit | 19 | export | 58 | 79/114/143 |
| mixed-cold 1 | confirm | 18 | search | 80 | 56/75/83 |
| mixed-cold 1 | confirm | 18 | export | 62 | 72/96/107 |
| mixed-warm 1 | submit | 17 | search | 72 | 59/94/107 |
| mixed-warm 1 | submit | 17 | export | 54 | 77/156/165 |
| mixed-warm 1 | confirm | 18 | search | 78 | 56/73/76 |
| mixed-warm 1 | confirm | 18 | export | 60 | 73/90/126 |
| mixed-cold 2 | submit | 19 | search | 74 | 60/86/113 |
| mixed-cold 2 | submit | 19 | export | 57 | 81/111/127 |
| mixed-cold 2 | confirm | 18 | search | 84 | 54/70/75 |
| mixed-cold 2 | confirm | 18 | export | 65 | 71/90/94 |
| mixed-warm 2 | submit | 19 | search | 72 | 61/87/107 |
| mixed-warm 2 | submit | 19 | export | 54 | 81/127/171 |
| mixed-warm 2 | confirm | 18 | export | 64 | 70/83/90 |
| mixed-warm 2 | confirm | 18 | search | 82 | 55/68/78 |

SQL means give reads, writes, begins, commits, rollbacks and milliseconds per PHP request. Cache totals give hits, misses, deletes, tag writes, removals, stale versions, creations and version advances. The extra version read can race with a concurrent write.

| Run | Operation | PHP requests | SQL per request | Cache totals | Peak PHP KiB |
| --- | --- | --- | --- | --- | --- |
| cold 1 | script | 19 | 1.58/0/0/0/0/1.2 | 31/36/0/60/0/0/28/0 | 2461 |
| cold 1 | page | 19 | 2.58/0/0/0/0/2.42 | 62/32/0/39/0/1/3/0 | 3417 |
| cold 1 | submit | 19 | 13.05/7.74/1/1/0/14.82 | 286/17/0/6/0/0/0/0 | 3688 |
| cold 1 | preview | 18 | 2/0/0/0/0/1.12 | 34/2/0/0/0/0/0/0 | 1019 |
| cold 1 | confirm | 18 | 6.67/1.5/1/1/0/5.48 | 357/33/0/21/0/0/0/0 | 2379 |
| warm 1 | script | 19 | 0/0/0/0/0/0 | 19/0/0/0/0/0/0/0 | 630 |
| warm 1 | page | 19 | 0/0/0/0/0/0 | 19/0/0/0/0/0/0/0 | 667 |
| warm 1 | submit | 19 | 13.05/7.74/1/1/0/13.7 | 284/19/0/5/0/0/0/0 | 3697 |
| warm 1 | preview | 18 | 2/0/0/0/0/1.12 | 34/2/0/0/0/0/0/0 | 1019 |
| warm 1 | confirm | 18 | 6.72/1.5/1/1/0/6.05 | 357/34/0/24/0/0/0/0 | 2379 |
| mixed-cold 1 | script | 19 | 1.58/0/0/0/0/0.73 | 34/33/0/59/0/0/27/0 | 2461 |
| mixed-cold 1 | page | 19 | 2.47/0/0/0/0/1.6 | 64/28/0/33/0/0/3/0 | 3412 |
| mixed-cold 1 | submit | 19 | 13/7.74/1/1/0/22.41 | 286/16/0/5/0/0/0/0 | 3697 |
| mixed-cold 1 | preview | 18 | 2/0/0/0/0/1.22 | 34/2/0/0/0/0/0/0 | 1019 |
| mixed-cold 1 | confirm | 18 | 6.72/1.5/1/1/0/6.17 | 357/34/0/22/0/0/0/0 | 2379 |
| mixed-cold 1 | search | 155 | 35/0/0/0/0/17.06 | 0/0/0/0/0/0/0/0 | 3826 |
| mixed-cold 1 | export | 360 | 9/1/0.67/0.67/0/5.96 | 0/0/0/0/0/0/0/0 | 3568 |
| mixed-warm 1 | script | 19 | 0/0/0/0/0/0 | 19/0/0/0/0/0/0/0 | 630 |
| mixed-warm 1 | page | 19 | 0/0/0/0/0/0 | 19/0/0/0/0/0/0/0 | 667 |
| mixed-warm 1 | submit | 19 | 13/7.74/1/1/0/22.28 | 286/16/0/5/0/0/0/0 | 3697 |
| mixed-warm 1 | preview | 18 | 2/0/0/0/0/1.26 | 34/2/0/0/0/0/0/0 | 1019 |
| mixed-warm 1 | confirm | 18 | 6.56/1.5/1/1/0/7.94 | 359/29/0/24/0/0/0/0 | 2379 |
| mixed-warm 1 | search | 150 | 35/0/0/0/0/17.37 | 0/0/0/0/0/0/0/0 | 3826 |
| mixed-warm 1 | export | 342 | 9/1/0.67/0.67/0/6.12 | 0/0/0/0/0/0/0/0 | 3568 |
| cold 2 | script | 19 | 1.58/0/0/0/0/1.17 | 31/36/0/60/0/0/28/0 | 2461 |
| cold 2 | page | 19 | 2.53/0/0/0/0/1.86 | 62/31/0/34/0/0/3/0 | 3417 |
| cold 2 | submit | 19 | 13.11/7.74/1/1/0/14.06 | 286/18/0/6/0/0/0/0 | 3696 |
| cold 2 | preview | 18 | 2/0/0/0/0/1.05 | 34/2/0/0/0/0/0/0 | 1019 |
| cold 2 | confirm | 18 | 6.72/1.5/1/1/0/4.97 | 357/34/0/20/0/0/0/0 | 2379 |
| warm 2 | script | 19 | 0/0/0/0/0/0 | 19/0/0/0/0/0/0/0 | 630 |
| warm 2 | page | 19 | 0/0/0/0/0/0 | 19/0/0/0/0/0/0/0 | 667 |
| warm 2 | submit | 19 | 13.05/7.74/1/1/0/15.17 | 286/17/0/6/0/0/0/0 | 3688 |
| warm 2 | preview | 18 | 2/0/0/0/0/1.15 | 34/2/0/0/0/0/0/0 | 1019 |
| warm 2 | confirm | 18 | 6.72/1.5/1/1/0/4.71 | 357/34/0/25/0/0/0/0 | 2379 |
| mixed-cold 2 | script | 19 | 1.58/0/0/0/0/1.04 | 33/34/0/59/0/0/27/0 | 2461 |
| mixed-cold 2 | page | 19 | 2.47/0/0/0/0/5.27 | 64/28/0/33/0/0/3/0 | 3412 |
| mixed-cold 2 | submit | 19 | 13/7.74/1/1/0/25.79 | 284/18/0/5/0/0/0/0 | 3697 |
| mixed-cold 2 | preview | 18 | 2/0/0/0/0/1.24 | 34/2/0/0/0/0/0/0 | 1019 |
| mixed-cold 2 | confirm | 18 | 6.72/1.5/1/1/0/5.32 | 357/34/0/23/0/0/0/0 | 2379 |
| mixed-cold 2 | search | 158 | 35/0/0/0/0/16.51 | 0/0/0/0/0/0/0/0 | 3826 |
| mixed-cold 2 | export | 366 | 9/1/0.67/0.67/0/5.64 | 0/0/0/0/0/0/0/0 | 3568 |
| mixed-warm 2 | script | 19 | 0/0/0/0/0/0 | 19/0/0/0/0/0/0/0 | 630 |
| mixed-warm 2 | page | 19 | 0/0/0/0/0/0 | 19/0/0/0/0/0/0/0 | 667 |
| mixed-warm 2 | submit | 19 | 13/7.74/1/1/0/17.95 | 286/16/0/5/0/0/0/0 | 3688 |
| mixed-warm 2 | preview | 18 | 2/0/0/0/0/1.14 | 34/2/0/0/0/0/0/0 | 1019 |
| mixed-warm 2 | confirm | 18 | 6.67/1.5/1/1/0/5.53 | 357/33/0/24/0/0/0/0 | 2379 |
| mixed-warm 2 | search | 154 | 35/0/0/0/0/15.96 | 0/0/0/0/0/0/0/0 | 3826 |
| mixed-warm 2 | export | 354 | 9/1/0.67/0.67/0/5.71 | 0/0/0/0/0/0/0/0 | 3568 |
