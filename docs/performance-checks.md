# Database and performance checks

Use the [paired workload](performance-baseline.md) for timings. Run each functional
check separately with `./characterize.ps1 -Scenario <name>`. These observations use
schema 4 and the runtime at `4403415` with the accompanying test changes.

## Widget reads and counts

Each bar represents the same two public reads in PHP. Editing the policy label
caused a partial reload. The warmed pair needed no database reads.

```mermaid
xychart
    title "SQL reads for a widget script and form"
    x-axis ["Cold", "Warm", "After edit"]
    y-axis "SQL reads" 0 --> 14
    bar [13, 0, 9]
```

In `open-form`, two controlled GETs reached PHP in each state. The first attempt
counted three requests from browser navigation, so the comparison now uses explicit
script and form requests after a cache reset. The file tag cache saw 5 hits, 17 misses
and 16 tag writes cold, then 2 hits and no misses or writes warm. Editing the policy
label advanced one tag. The new URL returned the revised text with 14 hits, 5 misses
and 13 tag writes. SQL reads were 13, 0 and 9 respectively. An earlier form accepted
the wording change and enforced current closing, address and consent rules.
The [gateway isolation check](security.md#dashboard-and-public-delivery) separately
exercises English and German scripts, host separation, session bypass and private errors.
No measured burst advanced a tag. Preserve targeted activity updates.

In `verification` the four immediate counts appeared 62.210–63.271 s after submission
and the two required counts 62.426–62.700 s after confirmation. These are upper bounds
from observing the response to seeing the refreshed embed, including polling and
administration checks. The 90 s test allowance is separate. Changing the cache lifetime
would require an agreed freshness target and evidence on invalidations under load.

In `daily-counts` three current controls and 2,500 counted rows aged 23 hours
contributed to the action total of 2,503. One widget reported 2,501 and its sibling
one. The other 2,500 recent rows were pending and 5,000 counted rows were 25 hours old.
The public action count included the older rows and a manual offset of five, giving
7,508. No API offset was configured. Both original index hints worked against the
installed names ending in `_idx`. Keep the hints from `27879a8`.

## MySQL plans

After checking the task, `daily-counts` doubles the first widget to 20,002 rows,
ages the 5,000 pending rows and adds one synthetic keyword per row. Inserting these
terms in bulk took 161.82 ms. This excludes normalization and other signing work.
One fifth of 20,002 synthetic queue rows are due. No worker consumes this plan fixture.

The [probe](../test/characterization/query-plans.php) uses MySQL 8.4 EXPLAIN ANALYZE
on representative selection predicates. The table shows estimated and observed rows
at the indicated access step and elapsed milliseconds at the root. Times include
instrumentation. The probes omit presentation joins, hydration, permission resolution
and CSV writing. The initial probes only explained marking. The revised probes
on `2cc3774` with review changes also executed each UPDATE and rolled it back.
Marking rows show affected rows, excluding rollback time, while the new
increment check shared the host. This repeat inserted the keywords in 253.51 ms.
MySQL reported 1,552 KiB of data
and 512 KiB of secondary indexes for the search table.

| Selection | Access | Estimate | Observed | ms | Ordering and result |
| --- | --- | --- | --- | --- | --- |
| Action | signing_petition_count_index2_idx | 10071 | 15004 | 2.51 | Covering count |
| Action daily | same | 9004 | 5004 | 1.35 | Covering range |
| Widget | signing_widget_count_index3_idx | 10071 | 15002 | 2.13 | Covering count |
| Widget daily | same | 5002 | 5002 | 1.42 | Covering range |
| Broad prefix | PRIMARY | 80 | 20 | 0.16 | Descending IDs, 20 primary keyword probes |
| Selective prefix | search_keyword_idx_idx | 100 | 100 | 0.473 | 75 matches, temporary deduplication and descending sort for 20 |
| English second page | language_id_idx | 10071 | 20006 | 29.5 | Ascending IDs, skip 10000 of 15004 |
| Unmarked participants | signing_inc_dl_data_idx | 9693 | 15004 | 4.85 | Ascending IDs |
| Participant marking | PRIMARY | 19386 | 15004 | 986.26 | Ordered update capped at 100000 |
| Marked participants | download_data_id_idx | 9693 | 10000 | 19.4 | First page by batch ID |
| Unmarked subscribers | signing_inc_dl_sub_idx | 5003 | 5003 | 8.67 | 5001 after widget restriction |
| Subscriber marking | signing_inc_dl_sub_idx | 5003 | 5001 | 381.89 | Ordered range update capped at 100000 |
| Marked subscribers | signing_inc_dl_sub_idx | 5001 | 5001 | 10.7 | First page by batch ID |
| Due mail | mail_due_idx | 4000 | 100 | 0.108 | Due time then ID |
| Reminder | signing_pending_index2_idx | 5000 | 5000 | 10.3 | Sort by update time and ID for 1000 |
| Deletion | signing_pending_index2_idx | 5000 | 1000 | 0.491 | Covering scan by creation time then ID |
| Choice reminder | signing_pending_index2_idx | 9443 | 15006 | 28.9 | Sort 3338 matches by request time then ID for 1000 |
| Choice expiry | signing_subscription_due_idx | 1662 | 1000 | 1.54 | Request time then ID |

Review replaced the preliminary unrestricted subscriber probe and full-row pending
probes. The increment rows now measure unmarked selection, marking and the actual
batch ID before rollback. Subscriber queries use the single campaign-owned widget.
Both pending jobs select IDs. After the signing probes, 5,000 counted rows received
pending newsletter choices aged four or fifteen days. Each selection is measured
with the whole limit available. The worker shares its limit across both selections.

Keep the current indexes. The selective lookup sorts a small result. The second page
scans more rows than it returns and the reminder sorts all pending candidates here.
Neither operation is identified as the cause of the mixed slowdown. The mixed export
uses one subscriber, and the reminder runs outside the burst. Before adding write
cost, repeat with realistic selectivity and more pages, including skew across actions.
No schema, migration, query, cache policy or worker configuration changed.

## Search and downloads

`search` checked normalized terms after submission, replacement and confirmation,
including removal of old terms. Participant and subscriber pages returned the expected
41 identities in descending order across pages of 20, 20 and 1. `resumed` added
a same-action search during submission and confirmation. A pending subscriber was
absent from the filtered list and the confirmed supporter appeared exactly once.

The first two attempts returned HTTP 500 during download creation before the new
signing. With explicit ownership and a populated country, the workflow completed
in 1,881 and 2,647 ms. Keeping those rights and changing only country to NULL
reproduced the 500. Doctrine can hydrate the sole distinct NULL as a scalar.
Normalize the result to an array before filtering empty countries. The same
countryless fixture then passed in 2,914 ms including worker and browser.
The English file excluded a German row and returned 10,001
original identities in order and the newly confirmed subscriber on page two.
Both bounce columns retained distinct values. An incomplete file could not be
retrieved. Withdrawing one of the prepared rows blocked further preparation,
the partial file and the previous complete file. This tests an append that fits
on the planned second page. It does not promise snapshot isolation across arbitrary
changes to page boundaries.

The additional `inflight-increments` scenario starts both participant and subscriber
increments before either prepares a page. A new verified subscriber arrives and an
existing participant confirms a pending choice. The original files preserve membership.
The next participant file adds only the new signing. The next subscriber file adds
both eligible addresses. Both histories then show no new rows.

## Backlog

```mermaid
xychart
    title "Messages remaining after each worker invocation"
    x-axis ["Start", "First", "Second", "Third"]
    y-axis "Queued messages" 0 --> 220
    bar [211, 124, 43, 5]
```

| Worker invocation | Remaining | Future | Confirmation queued | Worker and probe ms |
| --- | --- | --- | --- | --- |
| Before processing | 211 | 5 | Yes | — |
| First | 124 | 5 | Yes | 5335 |
| Second | 43 | 5 | Yes | 5036 |
| Third | 5 | 5 | No | 3233 |

`backlog` places five future messages ahead of 205 due messages by ID, then
submits one supporter through the widget. With the default limit of 100 and five
seconds per invocation, the worker left 124, 43 and 5 messages after 5,335, 5,036
and 3,233 ms respectively, including the state probes. That gives about 15.1
deliveries per second of worker and probe time. Mailpit recorded the confirmation
13,646 ms after the submission response. All five future messages remained.
The link produced one verified signing. These functional checks shared the host.
Use the isolated burst for performance comparisons.

Two preliminary checks stopped early. One assumed a full batch despite the time
limit and stopped with 114 queued, five future and the confirmation pending.
The next left 129, 43 and 5 and observed the confirmation after 12,569 ms but
checked a paginated sink count before following the link. The final check requests
enough results to verify all 205 deliveries. Neither interruption was an HTTP 500.

## Local profiling

Only use the following commands with the disposable synthetic workload. The ordinary
image contains neither profiler. Keep Docker access restricted. Treat container logs,
process memory, the temporary exchange directory and captures as private.

```powershell
./characterize.ps1 -Scenario jmeter-mixed-warm -Profiler spx
./characterize.ps1 -Scenario jmeter-warm -Profiler reli-ptrace
./characterize.ps1 -Scenario jmeter-warm
```

The [PHP-SPX release](https://github.com/NoiseByNorthwest/php-spx/releases/tag/v0.4.22)
compiled with phpize on Alpine PHP 8.5. The generic extension installer could not find
package.xml. The separate build uses the PHP toolchain, Linux headers and zlib.
Only the module enters the test container. The UI assets are absent. A random key
and loopback allowlist select JMeter submission POSTs. Two keyless requests, including
a report listing attempt, returned ordinary widget scripts. The analyzer accepts
only 20 submission profiles including setup. It removes the files before teardown.
The metadata includes URI, method, host and working directory. Never expose the UI
or share the raw event streams.

The initial warm profile without builtins recorded 13,626,380 bytes. Submission
p50/p95 rose to 147/181 ms from 90–96/112–113. Throughput was 10.92 requests/s and
2.62 confirmations/s, VM CPU 12.14%, used memory 1,855 MiB and PHP peak 3,701 KiB.
Builtins were missing from attribution. The mixed warm check with builtins produced
15,798,705 bytes, 300/369 ms against 138–148/163–175, 7.48 requests/s and 1.79
confirmations/s against 9.90–10.01 and 2.38–2.40. VM CPU was 21.57%, used memory
1,896 MiB and PHP peak 3,701 KiB. Both runs completed all 75 samples and reconciled
19 signings. The next test setup overlapped final counter polling in the mixed run.

Across captured calls, names containing hash, crypt or password accounted for
45.9% of exclusive wall time, PDO 11.5%, cache 2.6%, selected file primitives 0.1%
and other work 39.9%. These are coarse name groups derived from consecutive event
times. They do not identify a particular algorithm or justify weakening any checks.
Use SPX for occasional local investigation. It distorts latency and adds storage.

### Reli

The [Reli 0.12.0 image](https://github.com/reliforp/reli-prof/releases/tag/0.12.0)
ran as a separate container with no network or host mounts. It joined only the
disposable PHP PID namespace. The runner selects the first FPM child and starts
`inspector:trace` before browser setup. With `-Profiler reli`, UID 82 and no
capabilities, the inspector exited with permission denied. Its exception trace
is not a sample. The 75 HTTP requests still passed. The first privileged attempt
stopped before the workload because Docker's local driver rejected compression
with a single log file. The runner now bounds local logs to two 5 MiB files.

With `reli-ptrace`, container root and only SYS_PTRACE, the inspector remained
active through counter convergence on the initial run. The warm run reported 7,474 application
lines and 1,697 lines matching PDO or Doctrine. Repeated stack frames and idle
periods prevent interpreting those counts as time percentages. The capture also
showed password hashing. It includes setup and polling, misses other workers and
does not quantify dropped samples. All 75 requests succeeded with 19 verified
signings. Submission p50/p95 was 104/142 ms, throughput 11.28 requests/s and
2.71 confirmations/s, VM CPU 13.19%, used memory 1,901 MiB and PHP peak 3,688 KiB.
Compare the two warm controls above. One run cannot establish the overhead.

A repeat completed all signings but the inspector stopped before the final
check. Its 66,274 bytes of UTF-8 log payload contained only 683 application lines.
Two further attempts exited with code 255 while the selected worker was still
present. They captured 189,709 and 480,352 bytes, respectively. All 75 samples
passed in each run. The third interruption reported a PHP memory limit error
in the inspector. The first two causes are unproven. Exclude all three from
overhead comparisons. The runner checks the inspector and worker separately.
Payload size uses LF separators and excludes Docker framing and compression.

The final sidecar uses a 512 MiB inspector PHP limit instead of the image's
256 MiB and a 640 MiB container ceiling. The application limits are unchanged.
The bounded warm run completed all 75 samples and kept the worker and inspector
alive through verification. It captured 678,998 bytes and 6,967 application lines
with a 104 MiB sidecar peak, 14.55% VM CPU and 1,968 MiB VM memory in use.
Submission p50/p95 was 103/118 ms at 11.31 requests/s and 2.71 confirmations/s.
The observed peak was below both limits. This run alone cannot establish that
the higher limit prevents recurrence. Check exit status, redacted failure class
and memory pressure on subsequent runs before trusting the samples.

The runner stops and removes the sidecar before destroying the PHP project.
No raw frames are copied to the report. Docker operators can read local logs
and the inspector can inspect other processes in the shared namespace. The
selected PID limits sampling, not authority. Keep this opt-in procedure confined
to isolated reproduction until process access, log retention and redaction have
been reviewed for the deployment. No live profiling was performed.

## Integrated verification

The [38 existing functional scenarios](security.md#integrated-verification), including
the extended `open-form`, plus `daily-counts`, `resumed` and `backlog` ran in isolated
projects with up to three concurrent setups. All 41 regular scenarios passed.
The additional increment scenario passed separately after review, bringing the
regular total to 42. The revised plans, backlog and resumed download passed again.
The series began at `4403415` with the test changes. The countryless regression
was then run separately before and after the fix in `90014d8`. The access, export
and increment runs used that fix. All 84 scope checks passed, 15 files rejected
other accounts and disjoint increments matched the 14 participants and three
verified subscribers in the corresponding full files. Confirmation replay, later
opt-in, withdrawal, maintenance boundaries, SMTP recovery, worker overlap and
host isolation passed. The repeat observed immediate counts after 62.007–62.436 s
and required counts after 62.897–63.119 s. No installation or migration change
was needed.

Both [fault checks](signing-failures.md) passed separately from timing acceptance.
The database constraint caused two rollbacks and one skipped confirmation. All
three were pending with one delivery each. Retry verified all three. With former
storage, two script errors and one page error skipped two page loads and three
submissions, leaving five pending and queued. Replaying the missing submissions
enabled all eight previews. Five confirmation attempts included three errors
(two rollbacks and one committed), with three skipped and three verified. Reopening
the links brought the public count to eight. Current storage completed all eight
without errors. These injections cannot explain historical incidents without
traces. On recurrence preserve the redacted attempt and durable snapshot before
retry. The countryless creation error was confined to organizer downloads.

### Unprofiled controls

After the smoke test and both fault checks, series 3 ran sequentially at `90014d8`
with the accompanying harness, using the [baseline protocol](performance-baseline.md).
All 300 requests passed without skips, rollbacks or tag advances. Each run went
from one verified control through 18 pending to 19 verified, with the same deliveries,
three email action queue links and public counts as before. The mixed profiles
matched 303 searches and 231 CSV files. The country filter fix changes neither
SQL nor indexing. The competing fixtures have a populated country.

The cold mixed rate fell to 2.17 confirmations/s from 2.30–2.35. The generator
consumed 26.25 CPU seconds against 22.58–23.61. Submission SQL time fell to 13.58 ms
from 22.41–25.79 and writes were unchanged. The confirmation maximum rose to 81 ms.
Warm mixed throughput was 2.34 against 2.38–2.40 with a 269 ms maximum for one
competing download. These windows include generator and worker overhead. Do not
interpret faster submission medians as a throughput improvement.

An additional isolated cold mixed control completed all 75 samples and 18 new
signings in 7.897 s. All submissions and confirmations overlapped both competitors.
Submission and confirmation medians returned to 155 and 24 ms with maxima of
187 and 68 ms. Generator CPU was 24.41 s, VM CPU 22.53% and submission SQL
21.63 ms. The rate recovered to 2.28 confirmations/s. Keep both observations.
These bursts cannot distinguish a small throughput regression from scheduling
variation. Repeat longer alternating runs before tuning. Revert the country filter
commit only if a replacement still passes the countryless case. Neither profiler
requires a runtime rollback. Omit the profiler option and start a fresh run.

```mermaid
xychart
    title "Cold mixed workload across runs"
    x-axis ["Baseline 1", "Baseline 2", "Final", "Repeat"]
    y-axis "New confirmations per second" 0 --> 2.5
    bar [2.30, 2.35, 2.17, 2.28]
```

Times in ms show median and maximum. At 18 or 19 samples both p95 and p99 equal the maximum. The counter column is one observation per run.

| Run | Seconds | HTTP/s | Verified/s | Script | Form | Submit | Preview PHP | Confirm | Mail lag | Completion | Counter |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| cold 3 | 6.573 | 11.41 | 2.74 | 3/48 | 4/48 | 89/121 | 7/10 | 21/61 | 2088/2371 | 4868/5296 | 55420 |
| warm 3 | 6.12 | 12.25 | 2.94 | 4/32 | 3/5 | 96/116 | 7/10 | 20/52 | 2147/2346 | 4594/4941 | 52418 |
| mixed-cold 3 | 8.288 | 9.05 | 2.17 | 11/64 | 4/47 | 125/176 | 10/11 | 32/81 | 2381/2811 | 6180/6677 | 55475 |
| mixed-warm 3 | 7.707 | 9.73 | 2.34 | 4/40 | 4/29 | 136/181 | 8/12 | 21/67 | 2405/2793 | 5741/6190 | 49414 |

Cache start shows files and warm-up hits. VM figures give busy CPU %, used and total MiB, disk input and output KiB. Generator figures give CPU seconds and peak MiB. Schema figures give initial, final and additional KiB.

| Run | Cache start | VM | Generator | Schema |
| --- | --- | --- | --- | --- |
| cold 3 | 0/0 | 13.14/1912.68/15999.95/0/36384 | 17.01/517.16 | 3968/4160/192 |
| warm 3 | 79/84 | 12.93/1889.18/15999.95/0/34368 | 15.34/506.77 | 3968/4160/192 |
| mixed-cold 3 | 0/0 | 23.3/1946.39/15999.95/0/59180 | 26.25/500.76 | 3968/3968/0 |
| mixed-warm 3 | 79/84 | 22.53/1958.6/15999.95/0/57648 | 23.47/526.26 | 3968/3968/0 |

Overlap counts signing requests concurrent with both competitors in that phase. Competitor times include result checks and all requests per file.

| Run | Phase | Overlap | Operation | Completed | ms p50/95/99 |
| --- | --- | --- | --- | --- | --- |
| mixed-cold 3 | submit | 18 | search | 71 | 67/90/100 |
| mixed-cold 3 | submit | 18 | export | 53 | 88/137/149 |
| mixed-cold 3 | confirm | 15 | search | 79 | 64/94/96 |
| mixed-cold 3 | confirm | 15 | export | 62 | 81/120/130 |
| mixed-warm 3 | submit | 18 | export | 54 | 82/118/269 |
| mixed-warm 3 | submit | 18 | search | 72 | 64/91/117 |
| mixed-warm 3 | confirm | 18 | search | 81 | 55/69/82 |
| mixed-warm 3 | confirm | 18 | export | 62 | 71/86/106 |

SQL means give reads, writes, begins, commits, rollbacks and milliseconds per PHP request. Cache totals give hits, misses, deletes, tag writes, removals, stale versions, creations and version advances. The extra version read can race with a concurrent write.

| Run | Operation | PHP requests | SQL per request | Cache totals | Peak PHP KiB |
| --- | --- | --- | --- | --- | --- |
| cold 3 | script | 19 | 1.58/0/0/0/0/1.06 | 33/34/0/60/0/0/28/0 | 2461 |
| cold 3 | page | 19 | 2.53/0/0/0/0/2.21 | 63/30/0/38/0/1/3/0 | 3417 |
| cold 3 | submit | 19 | 13.05/7.74/1/1/0/15.23 | 285/18/0/6/0/0/0/0 | 3688 |
| cold 3 | preview | 18 | 2/0/0/0/0/1.07 | 34/2/0/0/0/0/0/0 | 1019 |
| cold 3 | confirm | 18 | 6.72/1.5/1/1/0/5.7 | 357/34/0/24/0/0/0/0 | 2379 |
| warm 3 | script | 19 | 0/0/0/0/0/0 | 19/0/0/0/0/0/0/0 | 630 |
| warm 3 | page | 19 | 0/0/0/0/0/0 | 19/0/0/0/0/0/0/0 | 667 |
| warm 3 | submit | 19 | 13.11/7.74/1/1/0/14.18 | 285/19/0/6/0/0/0/0 | 3697 |
| warm 3 | preview | 18 | 2/0/0/0/0/1.04 | 34/2/0/0/0/0/0/0 | 1019 |
| warm 3 | confirm | 18 | 6.72/1.5/1/1/0/5.55 | 357/34/0/24/0/0/0/0 | 2379 |
| mixed-cold 3 | script | 19 | 1.58/0/0/0/0/1.03 | 34/33/0/59/0/0/27/0 | 2461 |
| mixed-cold 3 | page | 19 | 2.47/0/0/0/0/1.56 | 63/29/0/33/0/0/3/0 | 3412 |
| mixed-cold 3 | submit | 19 | 13/7.74/1/1/0/13.58 | 286/16/0/5/0/0/0/0 | 3697 |
| mixed-cold 3 | preview | 18 | 2/0/0/0/0/1.51 | 34/2/0/0/0/0/0/0 | 1019 |
| mixed-cold 3 | confirm | 18 | 6.67/1.5/1/1/0/7.05 | 359/31/0/24/0/0/0/0 | 2379 |
| mixed-cold 3 | search | 150 | 35/0/0/0/0/18.4 | 0/0/0/0/0/0/0/0 | 3826 |
| mixed-cold 3 | export | 345 | 9/1/0.67/0.67/0/6.49 | 0/0/0/0/0/0/0/0 | 3568 |
| mixed-warm 3 | script | 19 | 0/0/0/0/0/0 | 19/0/0/0/0/0/0/0 | 630 |
| mixed-warm 3 | page | 19 | 0/0/0/0/0/0 | 19/0/0/0/0/0/0/0 | 667 |
| mixed-warm 3 | submit | 19 | 13/7.74/1/1/0/17.98 | 286/16/0/5/0/0/0/0 | 3688 |
| mixed-warm 3 | preview | 18 | 2/0/0/0/0/1.2 | 34/2/0/0/0/0/0/0 | 1019 |
| mixed-warm 3 | confirm | 18 | 6.67/1.5/1/1/0/5.57 | 357/33/0/23/0/0/0/0 | 2379 |
| mixed-warm 3 | search | 153 | 35/0/0/0/0/17.14 | 0/0/0/0/0/0/0/0 | 3826 |
| mixed-warm 3 | export | 348 | 9/1/0.67/0.67/0/6 | 0/0/0/0/0/0/0/0 | 3568 |
