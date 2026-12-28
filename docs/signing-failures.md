# Signing failure investigation

## Reproduction

Use the [local characterization setup](characterization.md) and run the [ticket 01 commands](../.scratch/database-performance/issues/01-diagnose-signing-http-500.md#comments) sequentially on an otherwise idle Docker host. Repeat the four profiles independently. Run the separate fault check with `./characterize.ps1 -Scenario jmeter-failure-cold`. Never run it against a shared database.

The instrumented profiles use fresh schema 4, synthetic participants, internal networking and Mailpit. PHP has two CPUs and 768 MiB, MySQL two CPUs and 1 GiB. Both solo and mixed profiles prepare the same six widgets, export fixtures and authenticated sessions. Only mixed runs repeat filtered searches and CSV downloads. Cache state describes the Symfony tag store. The smoke check verifies routing and delivery separately.

## What a failure tells us

- JMeter stops the affected thread on error. Keep every observed script, page, submission and confirmation failure. An HTTP 200 can still fail a response assertion. A transport failure has no reliable HTTP status. A failed process or unreadable sample file can leave attempts unknown.
- The disposable harness correlates the operation and a batch-local row position with the PHP shutdown event. It reports JMeter and PHP status together, a fatal error flag, a fixed exception category and Doctrine reads, writes and transaction boundaries. The disposable container retains exception class, numeric code and source location for local diagnosis. Direct PDO operations are outside the profiler. Missing PHP events do not prove that the request never arrived.
- Compare each affected input with the other inputs in fixture order. The last input in a measured burst is the already verified control. Counts cover matching signings, pending, counted, verified, linked queue entries and confirmation messages in Mailpit. These are point-in-time observations before cleanup. A delayed worker or request can still change state. Compare the public count from the widget script separately.
- Keep exchange data and raw profiles private. Never publish request paths, SQL values, exception messages, identities or links.

## Reproduced file-cache race

Run `./characterize.ps1 -Scenario jmeter-cache-cold` separately. Four threads share one petition with eight synthetic supporters. The diagnostic uses the storage class from before `b146fb0` and the current storage on the same runtime. Both runs start with a fresh tag cache before the script batch and again after confirmation previews. This second reset isolates competing confirmation POSTs. It is an experimental condition outside the regular profiles.

The tagging plugin checks a short-lived lock before writing a cache entry. One worker creates the lock and later removes it on unlock. Another worker can find the lock in the file existence check and then fail to open it. The probe pauses the writer for 10 ms after creating the lock and the reader for 30 ms before opening it. The application performs the real unlock. The probe never deletes individual files or raises the exception itself.

With the earlier storage, opening the vanished lock raised `sfCacheException` at line 219 of the installed Symfony file cache. With the current storage, a failed read clears the cached file status and checks again. A missing file acts as an expired entry. An existing unreadable file still raises the exception. The check requires an observed disappearance on both paths. Scheduling affects which requests encounter the race.

| Earlier storage experiment | Observed effects |
| --- | --- |
| Initial run without resetting after previews | One script, one page and one submission returned HTTP 500. One script, two pages and three submissions were skipped. The failed POST rolled back. None of the three failed inputs left a signing or queued mail. Four pending signings remained. After filling in the four missing inputs, all eight confirmations succeeded without observed lock loss. |
| Cold confirmation run | Two scripts and one page failed. Two pages and three submissions were skipped. Five signings were pending before filling in the three missing inputs. Five of eight confirmations ran, three returned HTTP 500 and three were skipped. Two failures rolled back and left pending signings. The third failed after commit and remained counted and verified. Each affected supporter had one delivered confirmation and no linked queue entry left. The public count was three, matching the database. |

The current storage completed all eight submissions and confirmations in both experiments. During the cold confirmation run, lock loss occurred on script, page, submission and two confirmations. This matches the location of the [Epic 6 cache failure](security.md) and demonstrates how an HTTP 500 can occur before or after commit. The deliberate scheduling changes do not estimate how often this happens or identify every historical failure.

Repeating the cold experiment with replay checks gave the same failure and skip counts on the previous storage, including two rollbacks and one committed failure. Reopening all eight links completed the remaining signings. Both arms ended with eight verified signings, eight delivered confirmation messages, no linked queue entries and a public count of eight. The current storage handled lock loss during script, page, submission and one confirmation. These diagnostic runs shared the Docker host with functional tests and are excluded from the matched runs below.

A further run on `702afc0` with the reviewed reporter reproduced the same failure and skip counts. This time all three failed confirmations committed before the error. Both arms again finished with eight verified signings after replay on the previous storage. The database interruption below also passed with two correlated database failures. These results show why the HTTP status alone cannot determine whether a supporter needs to retry.

## Controlled interruption

The isolated check submits three signings and processes the local queue. A temporary database constraint rejects verification. Two JMeter threads each encounter HTTP 500 and stop. One confirmation is skipped. The previous reporter printed only one failed operation even though it counted both errors. Each affected PHP request showed a Doctrine MySQL exception, three reads, one write, one transaction start, no commit and one rollback. Each input retained one pending signing, zero counted or verified, zero linked messages waiting and one delivered confirmation. The public counter remained zero. After removing the constraint the same three links succeeded.

This reproduces a known database rejection to test the diagnostic path. It supplies no causal evidence about historical failures.

## Matched runs

On 28 December 2026 the single-supporter smoke check passed at `d74e5b7`. Two sequential series on that revision with the ticket 01 instrumentation passed. The second series also polled public counters after the timed window. The queue probe between submission and worker startup adds a CLI invocation, so these runs should not be used for a speed comparison with older revisions.

| Profile | Cache files / warm-up hits in both runs | Submission / confirmation requests overlapping both competitors, first run | Second run |
| --- | --- | --- | --- |
| Solo cold | 0 / 0 | No competing requests | No competing requests |
| Solo warm | 79 / 84 | No competing requests | No competing requests |
| Mixed cold | 0 / 0 | 18 / 18 | 18 / 16 |
| Mixed warm | 79 / 84 | 15 / 18 | 19 / 18 |

Each run completed 19 script loads, 19 pages, 19 submission attempts and 18 confirmations with zero failed or skipped samples. The setup signing was verified separately. At submission the 18 pending signings had one linked queue entry each. Repeating the control added none. Each new supporter received exactly one confirmation in Mailpit. After confirmation three linked messages remained on the fixed-target email action. Later target delivery is outside this check.

All runs ended with zero pending, 19 counted and 19 verified. The first public response after confirmation still showed only the setup signing. In each second-series run all six public counters caught up within the existing 90-second test allowance, showing 3, 4, 3, 3, 3 and 3. Neither the immediate observation nor the allowance establishes a latency target.

## Historical evidence and limits

| Observation | Evidence still available | Next diagnostic step on recurrence |
| --- | --- | --- |
| [Early warm solo runs](signing-measurements.md) | One confirmation had no recorded status after 18 pending and one counted. A separate submission returned HTTP 500. Final effects were not recorded. | Check generator completion and sample availability first. Match each operation to PHP shutdown and committed effects before classifying a server failure. |
| [Matched warm solo run](matched-measurements.md) | One HTTP 500 among 17 confirmations, one skipped, two pending and 17 verified including the control. | Compare failed and skipped inputs separately with transaction and delivery counts. |
| [Earlier cold solo and warm mixed runs](characterization-baseline.md#repeat-measurements) | One HTTP 500 among 17 confirmations in each. Search and export also failed in the mixed run. | Separate competitor events from signing failures and check whether either operation failed before PHP. |
| [Epic 5](../.scratch/database-performance/issues/01-diagnose-signing-http-500.md#comments) | Cold confirmation failed once in 17 attempts. Warm submission failed twice in 14. Other stacks were running. Sequential repeats passed. | Preserve resource and setup failures separately, then repeat the same profile in isolation with request correlation. |
| [Epic 6](security.md) | An earlier cold page and warm confirmation each returned HTTP 500. A later mixed warm confirmation traced to a failed file-cache read. The maintenance run without a status and infrastructure startup failures had no equivalent trace. | Check exception location and operation first. For a cache read failure distinguish disappearance from an existing unreadable entry. For missing events check PHP worker termination and gateway status before inferring an application cause. |

No historical trace identifies the exact file or interleaving behind the earlier failures. Retrying successfully cannot recover that evidence. Keep these cases open as uncertainties and rerun the affected profile before tuning if they recur.
