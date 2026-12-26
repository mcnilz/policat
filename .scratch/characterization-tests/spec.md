# Epic 2 · Characterization Tests

**Status:** ready-for-agent

## Problem Statement

The local smoke test proves that one supporter can sign an English petition and confirm by email. It cannot tell an organizer whether a retry changes the count twice, a subscriber appears in the wrong export, or an active search slows down signing. Without repeatable observations, maintainers risk losing useful behavior during modernization or preserving an old defect as a requirement.

## Solution

Give contributors a reproducible way to exercise the existing platform with synthetic campaigns and supporters. Show what each actor sees, what the system saves and which messages it sends. Establish a separate performance baseline for the same workflow under load. Distinguish confirmed requirements, observed behavior and open questions in every report.

## User Stories

1. As a contributor, I want to run the checks on a disposable local installation, so that my existing campaigns survive the run.
2. As a maintainer, I want to repeat a scenario with the same starting data, so that I can compare revisions.
3. As an organizer, I want to see how each validation setting affects participation, so that I can interpret public counts.
4. As a supporter, I want my subscription choice tracked independently of confirmation, so that I know what I consented to.
5. As a supporter, I want to retry a pending signing, so that I can complete it after losing the first email.
6. As a supporter, I want to opt in after signing, so that changing my preference does not silently add another participant.
7. As an organizer, I want to know what happens when two submissions arrive together, so that I can trust the resulting records and totals.
8. As an organizer, I want to know what a repeated confirmation triggers, so that I can identify duplicate mail or quota use.
9. As a campaign manager, I want to trace targeted participation across waves, so that I can distinguish new recipients from duplicate deliveries.
10. As a supporter, I want to know when reminders are sent, so that a retry does not cause unexpected follow-up mail.
11. As a data owner, I want to see which pending records are removed and when, so that I can assess retention behavior.
12. As a supporter, I want to understand the difference between unsubscribing and deleting a signing, so that I know which data remains.
13. As an organizer, I want to find a signing using normalized contact terms, so that a successful submission is also discoverable.
14. As an organizer, I want to create and translate an action, so that I can check the language and content of each published widget.
15. As a visitor, I want to open an embedded form without an organizer session, so that I see the public experience.
16. As a maintainer, I want comparable screenshots of key screens, so that I can spot visual regressions during frontend changes.
17. As a campaign administrator, I want to compare access across two campaigns, so that membership in one does not confer access to the other.
18. As a widget owner, I want to verify which subscriptions I may see and download, so that I can respect ownership boundaries.
19. As an organizer, I want to compare filtered search results with known participants, so that missing or unrelated records are visible.
20. As a data owner, I want to compare participant and subscriber exports, so that I can identify differences in eligibility.
21. As an organizer, I want to reconcile successive incremental downloads with a full export, so that I can detect gaps and duplicates.
22. As a maintainer, I want to distinguish intentional re-export after a change from repetition of unchanged rows, so that tests capture the correct rule.
23. As an operator, I want to compare signing with cold and warm caches, so that I can quantify the cost of a cold start.
24. As an operator, I want to measure signing during concurrent searches and exports, so that I can identify contention.
25. As a maintainer, I want to reconcile completed confirmations with database counts, so that failed requests cannot inflate measured throughput.
26. As a contributor, I want useful failure reports without secrets or supporter details, so that I can share findings safely.
27. As a maintainer, I want unexpected behavior recorded separately from approved expectations, so that a future fix does not look like a regression.

## Implementation Decisions

- **Shared environment.** Reuse the local Docker Compose stack, generated credentials, PowerShell workflow and fresh schema baseline from Epic 1. Provide separate commands for functional checks and opt-in load measurements. Use disposable project resources, deterministic synthetic fixtures and isolated browser sessions. Resolve identifiers at runtime. Clean up only resources created for the run, including on failure.
- **Observation and intent.** Record the revision, starting state, actor, action, expected result where agreed and observed result. Use source and history to explain surprising outcomes. Flag suspected defects, privacy concerns and unresolved product decisions separately. Preserve a minimal reproducer and record the maintainer's decision beside the finding before treating disputed behavior as a required invariant.
- **T1 · Signing.** Exercise the normal widget submission and confirmation flow. Track counted status, verification and subscription independently. Observe record identity, search terms, public and administrative totals, quota changes, queued and delivered mail and any target or wave effects at each transition. Use the actual worker and local mailbox.
- **T2 · Administration and exports.** Use two campaigns, at least two widget owners, a campaign member with limited rights and an unrelated account. Define the expected access matrix before exercising it. Keep participant and subscriber download histories separate. Compare synthetic row identities within each authorized scope. Isolate updates that can restore export eligibility from tests of unchanged records.
- **T3 · Measurements.** Adapt the historical JMeter scenario and widget input list to the isolated application. Reuse its request sequence and replace extraction of confirmation codes from submission responses with correlation through Mailpit. Keep setup traffic separate from measured traffic. Use bounded concurrency and document the load generator's resource cost and any instrumentation overhead.
- **Data handling.** Restrict all requests and delivery to the local environment. Keep real providers, payments, profiling services and stress controllers disabled. Keep screenshots, downloads, raw samples and captures local. Share only redacted summaries. Omit credentials, request bodies, identifying search terms, cookies, signing codes and sensitive URLs from diagnostics.

## Testing Decisions

Use the running application as the primary test boundary. Extend the existing Chromium scenario for user interactions and use ordinary HTTP requests for controlled concurrency and load. Run existing CLI jobs for delivery and maintenance. Use database fixtures to establish time boundaries and read-only checks to corroborate visible outcomes. Obtain confirmation links exclusively from messages. Assert externally meaningful outcomes and durable effects without coupling tests to helper calls, query text or incidental markup.

### T1 · Signing, confirmation and maintenance

- [x] Run all six combinations below. Record the observed state after submission, after queue processing and after confirmation where offered. Compare each result with the source-derived starting hypotheses. Investigate discrepancies before changing expectations.

| Verification setting | Subscription choice | Initial count eligibility | Confirmation mail to check |
| --- | --- | --- | --- |
| Required | No | Pending | Requested |
| Required | Yes | Pending | Requested |
| Only if subscribing | No | Counted | Skipped |
| Only if subscribing | Yes | Counted | Requested |
| No requirement | No | Counted | Observe actual delivery |
| No requirement | Yes | Counted | Observe actual delivery |

- [x] Cover invalid submissions, a pending retry, a repeated counted signing, a later opt-in and replay of the original and latest message links. Compare row replacement or reuse, search visibility, count deltas, verification, subscription, messages and quotas.
- [x] Submit two requests for the same synthetic identity simultaneously and repeat with two concurrent confirmations. Capture both responses and the final durable effects. Identify duplicate or lost effects explicitly.
- [x] For retained targeted actions, cover no matching target, an additional wave and repeat participation. Reconcile contacts, scheduled work, deliveries and quota changes. Document any excluded action kind and why it cannot run locally.
- [x] Place pending fixtures immediately before, at and after the configured cutoffs with a controlled time reference. Check reminder eligibility by last update and deletion by creation time. Exercise the defaults of three and fourteen days, repeat runs, batch limits and already counted controls. Distinguish cleanup eligibility from link expiry.
- [x] Verify unsubscribe and deletion outcomes separately across participation, search, subscriber eligibility, pending mail and related records. Record any residual data without exposing its contents.

### T2 · Administration, ownership, search and downloads

- [x] Automate login, campaign and action creation, translation, publication and embedding on a separate local origin. Verify localized text, language, form, assets and counters in a fresh session. Capture reproducible local screenshots with fixed viewport and locale.
- [x] Check allowed and denied access for each actor across both campaigns, actions and widget owners. Check the user interface and direct requests for listing, search, export preparation and file retrieval. Report any disclosure or unauthorized side effect as a defect.
- [x] Compare filtered and paginated results with known synthetic identities. Include normalized terms, empty results and records affected by retries. Establish whether unverified opt-ins are visible and exportable for each owner.
- [x] Parse full and incremental participant and subscriber downloads. Compare row identities and multiplicities with the eligible fixture set. Check an empty second increment, newly eligible records and independent histories. Require disjoint increments for unchanged records and reconcile their union with a full export at the same cutoff.
- [x] Exercise an update that may trigger re-export where supported. Document its effect separately and check that unrelated records remain excluded.

### T3 · Repeatable measurement baseline

- [x] Verify widget script retrieval, signing page, submission, worker delivery and confirmation against resulting database state before applying load. Prove ordinary responses omit stress-only confirmation data and stress entry points are inaccessible.
- [x] Define fixture distribution, request mix, resource limits, cache state, warm-up, concurrency, duration and repeat count. Hold other variables constant for each comparison. Include minimal, typical and extended forms, duplicates, verification and retained action kinds.
- [x] Compare cold and warm caches for signing alone and signing with concurrent filtered search and export. Verify that the competing work overlaps and produces correct results. Restore equivalent starting data between runs.
- [x] Report completed signings per second separately from requests per second, errors, p50, p95 and p99 latency by operation, queue lag and end-to-end confirmation time. Reconcile attempted, pending, counted and verified totals.
- [x] Record SQL reads, writes, transaction boundaries and SQL time per request, cache hits and invalidations, PHP peak memory, host CPU, RAM and disk I/O. Document collection methods, missing observations and measurement limitations. Keep historical estimates separate from measured results.

## Out of Scope

Product behavior changes, defect fixes, redesigned permissions or consent rules, new public endpoints, schema changes, performance tuning, major dependency upgrades, production deployment and historical data migration. The baseline establishes observations for later work. It does not certify production capacity or security.

## Further Notes

Epic 1 provides the first runnable reference. Keep its smoke test independently usable. Publish repeatable commands, scenario coverage, observed exceptions and a sanitized measurement summary before closing this epic. Mark unmet criteria explicitly. Review the ticket breakdown with the maintainer before publishing individual issues.

## Resolution

All 16 tickets have recorded evidence. See the [scenario map and observations](../../docs/characterization-baseline.md) and [final performance comparison](../../docs/matched-measurements.md). The functional suite, diagnostic exports, JMeter check and independent Epic 1 checks ran on the integrated baseline. After review, 13 affected scenarios passed again. The review separated open product decisions from checks, aligned both measurement fixtures and added failure reconciliation. Eight complete runs and one failed attempt exercised the revised protocol.

The checkboxes record characterization coverage. Strict MySQL still blocks participant exports and campaign CSV preparation. Participant file reconciliation required a separate disposable diagnostic configuration. Duplicate submissions, retention after deletion and intermittent HTTP 500 responses remain product findings. Local billing stayed disabled. Cache version sampling is non-atomic and resource measurements cover the Docker VM. No application behavior changed.
