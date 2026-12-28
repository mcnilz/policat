# Epic 7 · Database and Performance

**Status:** ready-for-agent

**Blocked by:** None. T3, R1 and L8 are complete. Start with [issue 01](issues/01-diagnose-signing-http-500.md) before tuning.

## Problem Statement

A supporter who sees an error after submitting a form or confirming by email cannot tell whether their signing counted or whether retrying will send another message. Local load tests have failed at both steps. Successful reruns leave the original outcomes unexplained.

Organizers need to find participants and download eligible records while a campaign is busy. Operators need to know which work delays signings, how quickly the public count changes and what a faster search would cost in writes, memory and disk space.

## Solution

Trace failed attempts through the signing, queue, delivery and public count. Reproduce the same campaign activity with and without competing organizer work. Use those results to choose one bottleneck at a time and retain improvements only when supporters and organizers still get the correct results at an acceptable cost. Give operators a way to investigate production traffic on their own infrastructure.

## User Stories

1. As a supporter, I want the widget to load promptly on the first visit, so that I can participate when a campaign launches.
2. As a supporter, I want a busy widget to show the current action and language, so that I understand what I am signing.
3. As a supporter, I want to submit an open form after a wording edit, so that I can finish without starting over.
4. As a supporter, I want my signing to succeed during a large download, so that organizer activity does not interrupt my participation.
5. As a supporter, I want a safe retry after an interrupted submission, so that I cannot accidentally add a second signing.
6. As a supporter, I want my confirmation message to arrive promptly, so that I can finish while the action is open.
7. As a supporter, I want confirmation to take effect once across repeated attempts, so that my participation is counted correctly.
8. As a supporter, I want prompt public feedback when my signing qualifies, so that I can see the campaign progress.
9. As a supporter, I want my newsletter choice handled separately, so that immediate counting never exposes an unconfirmed subscription.
10. As a supporter, I want withdrawal to remain effective during a download, so that an obsolete file cannot be retrieved later.
11. As an organizer, I want new eligible signings to appear in filtered searches, so that I can find participants even during a burst.
12. As an organizer, I want accurate action and widget counts, so that I can compare campaign activity across embeds.
13. As a widget owner, I want searches and downloads limited to my authorized records, so that other owners' data stays private.
14. As a data owner, I want a resumed download to retain my filters, so that later pages contain the intended records.
15. As a data owner, I want successive increments to account for concurrent signings, so that I receive each eligible change once.
16. As an operator, I want to distinguish a failed request from a failed test setup, so that I investigate the right component.
17. As an operator, I want to see which effects survived a failed request, so that I can assess the consequences of a retry.
18. As an operator, I want to see whether pending jobs fall behind, so that faster page responses do not conceal delayed delivery or cleanup.
19. As an operator, I want to compare cold and warm runs under the same limits, so that I can judge a change on the hardware available.
20. As an operator, I want to profile selected traffic locally with known overhead and privileges, so that I can investigate slow requests without sharing supporter data.
21. As a maintainer, I want a repeatable comparison including unsuccessful experiments, so that I can explain why a query, index or cache policy was kept.

## Implementation Decisions

- Complete the failure investigation first. Correlate each failed operation with redacted application, PHP and MySQL evidence and a successful control. Separate HTTP errors, missing statuses, skipped operations and infrastructure failures. Record a reproducer and regression check for each established cause. For unresolved cases document uncertainty and the next diagnostic step. Exclude compromised runs from speed comparisons and retain them in the report.
- Establish a fresh baseline on the current PHP 8.5 stack and clean MySQL schema. Keep the two Symfony applications, shared database, queue and CLI workers. Record revisions, fixture distribution and volume, limits, concurrency, duration, instrumentation, cache configuration and competing workloads. Hold these constant across repeated paired runs except for the change under test.
- Capture MySQL execution plans for filtered search, action and widget counts, paged and incremental downloads, and pending jobs. Compare selected indexes, estimated and observed work, ordering and elapsed time at representative cardinalities. Check the 24-hour count task's index hints against the installed schema and run the task. Preserve deliberate range scans, bounded batches, language ordering and activity updates that avoid unnecessary invalidation until evidence supports a change.
- Measure public reads reaching PHP separately from SQL per PHP request. Identify the active cache stores, hits, misses, tag changes and invalidations. Time visible counter changes from eligibility. Preserve current submission checks for edited forms and isolation of private responses across hosts and users.
- Choose one measured bottleneck per experiment. State the expected gain, acceptable costs and rollback procedure before comparing results. Compare variability across repetitions, including tail latency, extra writes, index size and resource use. Reject changes with incorrect results, inconclusive gains or unacceptable costs. A documented decision to keep the baseline is valid.
- For schema changes, update the Doctrine schema and verify generated output, fresh installation, forward migration from the current baseline and restoration. Keep unrelated cleanup separate.
- Evaluate PHP-SPX for local development and Reli for production diagnostics in isolated containers. Compare enabled and disabled runs, PHP compatibility, privileges, captured data, access restrictions, cleanup and overhead. Document a verified optional self-hosted procedure for starting and stopping collection, or record what still blocks safe use. Keep the default runtime independent of profiling.

## Testing Decisions

- Use the existing JMeter HTTP workflow as the primary acceptance test. Start with the smoke scenario through widget script, form, submission, real queue worker, Mailpit, preview and explicit confirmation. Check durable outcomes and public responses. SQL plans, cache events and profiles explain observations. Tests should survive equivalent query rewrites.
- Repeat cold and warm signing alone and with simultaneous filtered search and CSV export. Verify initial cache state and actual overlap of both competing operations with submission and confirmation separately. Cover minimal, typical and extended petitions, email actions, email to lists, pledges and confirmed duplicates.
- In the existing burst, separate the verified setup signing from 18 new signings and one duplicate submission. Expect 18 pending before confirmation and 19 counted and verified including the control after confirmation, with none pending. Check per-widget state, queue entries, sink deliveries and public counts even on partial failure before teardown. Preserve every failed attempt alongside reruns.
- Reuse concurrency, verification, search, access, export, increment, withdrawal and isolation scenarios for affected behavior. Compare eligible row identities, search visibility, CSV content and increment boundaries during concurrent writes. Check retries, independent newsletter consent, revocation and owner isolation. A successful response alone cannot establish that search indexing or delivery succeeded.
- Report completed signings and requests per second, sample sizes, per-operation p50/p95/p99 and errors. Separate HTTP timing from queue lag and end-to-end completion. Record reads, writes, transaction starts, commits, rollbacks and SQL time per request, cache activity, PHP peak memory, CPU, RAM, disk I/O and storage growth. Identify measurement boundaries, missing observations and generator overhead.
- Use synthetic data, isolated services and the local sink only. Keep stress controllers inaccessible and stress codes absent. Keep raw captures local. Publish only sanitized aggregates and diagnostic findings without contact details, tokens, request bodies, SQL values or confirmation links.

## Out of Scope

Production deployment or live profiling, external delivery, a cloud profiling service, restoring XHProf or XHGui, replacing the framework or queue, UI redesign, historical database conversion and release rehearsal are outside D1. Recreating the historical Varnish and Memcached setup or a shared 4 GB budget is optional.

## Further Notes

Use the [measurement protocol](../../docs/modernization-plan.md#measurement-protocol), [JMeter workflow](../../docs/jmeter.md), [matched measurements](../../docs/matched-measurements.md) and [profiling decision](../../docs/local-integrations.md#profiling-in-production). The file-cache race observed in [Epic 6](../../docs/security.md) does not establish the cause of earlier failures. Short bursts cannot establish production capacity. The [counter test allowance](../../docs/verification.md#counter-feedback) is not a service target.

Close the epic after reviewing issue 01, the reproducible baseline, query plans, profiling evidence and decisions for each experiment. Record remaining risks and verify retained changes together against the same workload and behavior checks.

## Resolution

All ten tickets are complete. The [baseline](../../docs/performance-baseline.md) and
[integrated checks](../../docs/performance-checks.md#integrated-verification) cover
the confirmed countryless download fix, query plans, cache and queue measurements,
profiler limits and unsuccessful attempts. Retain the current indexes and cache
policy. Historical signing failures remain unattributed. Production capacity
and deployment approval remain outside this epic.
