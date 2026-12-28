# Modernization plan

See [local development](local-development.md) for executable checks and results after Phase 0.

**Phase 0 completed static discovery at `5c64998` on 26 December 2026.** See [architecture](architecture.md), [dependency checks](dependencies.md) and [signing and privacy](security.md) for the initial assessment. Epics 1 and 2 established a runnable local stack, [characterization results](characterization-baseline.md) and [matched measurements](matched-measurements.md). Epic 3 promoted the [shared PHP 8.5 runtime and restored strict MySQL exports](php-modernization.md).

Martin confirmed there is no installed system to migrate and no mandatory legacy integration. Prefer clean installation and pragmatic removal. Keep campaign creation, localized actions, embedding, signing, verification, ownership, search and export as the proposed first working path. Preserve the monolith and efficient implementation. Evaluate other features individually. No historical database replay, credential conversion, queue conversion or external client compatibility project is required.

The target is a self-hosted open-source platform. [Keep the full billing workflow and retain manual bank transfer as the only payment method](local-integrations.md#billing-and-payment-decision). Preserve [external donation links, translations and widget owner settings](local-integrations.md#external-donation-links).

Epic 4 [removed Facebook page tabs and preserved sharing](local-integrations.md#facebook-page-tabs-and-sharing). Administrators configure channels centrally and organizers select which ones to show per action.

Epic 4 [removed OpenECI](local-integrations.md#openeci-removal) and preserved general referral functionality.

Epic 4 [removed Rapidmail and kept the newsletter export interface](local-integrations.md#newsletter-export-providers) for future providers.

[Retain and modernize API v2](local-integrations.md#api-v2-and-collaboration) to support collaboration between organizations, a core PoliCAT use case.

[Keep bounce webhooks optional](local-integrations.md#bounce-handling). When hard-bounce deletion is enabled, remove unverified signings even if already counted and adjust the counter accordingly. Preserve verified signings.

[Use self-hosted bot protection](local-integrations.md#self-hosted-bot-protection). Keep additional CAPTCHA checks configurable in administration.

Epic 4 [removed Tawk.to](local-integrations.md#support-and-contact). Internal contact and ticket handling remain available alongside an optional support link.

## Epic checklist

- [x] **[Epic 1 · Local Development](../.scratch/local-development/spec.md)** (L1, L2, L3, L4, L5, L6)
- [x] **[Epic 2 · Characterization Tests](../.scratch/characterization-tests/spec.md)** (T1, T2, T3)
- [x] **[Epic 3 · PHP Modernization](../.scratch/php-modernization/spec.md)** (R1)
- [x] **[Epic 4 · Legacy Removal & Simplification](../.scratch/legacy-removal/spec.md)** (L7, L8)
- [x] **[Epic 5 · Frontend Modernization](../.scratch/frontend-modernization/spec.md#resolution)** (A1)
- [x] **[Epic 6 · Security and Privacy](../.scratch/security-privacy/spec.md)** (R2, R3, R4)
- [x] **[Epic 7 · Database and Performance](../.scratch/database-performance/spec.md#resolution)** (D1)
- [ ] **[Epic 7B · OpenTelemetry](../.scratch/opentelemetry/spec.md)** (D2)
- [ ] **Epic 8 · Operational Readiness** (O1)
  - [ ] [Mandatory before production: remove the mail validator exception](../.scratch/operational-readiness/issues/01-mail-validator.md)

Link each epic title to its spec when published. Track partial progress in the [individual tickets](agents/issue-tracker.md). Check an epic in the same commit that closes its verified spec. Reopen the checkbox if an outcome becomes outstanding again.

## Epic 4 installation baseline

The [clean installation](local-development.md#database-baseline) now starts at version 4 with newsletter request times, mail delivery state, participation links, mail suppression and export retention. [Ticket 11](../.scratch/legacy-removal/issues/11-consolidate-migrations.md#resolution) records the verified migration, restoration and functional results. [Epic 5](frontend-build.md#operator-checks) added configurable sharing and optional support while preserving internal contact.

## Epic 2 findings to address

The middle column records the original Epic 2 findings. The last column tracks the fixes and regression checks. Deployment and storage checks remain separate [release requirements](security.md#retention-and-release-checks).

| Epic and work package | Finding | Follow-up and verification |
| --- | --- | --- |
| 5 · Frontend Modernization · A1 | The [German widget](../.scratch/characterization-tests/issues/08-capture-localized-administration-and-widget-workflows.md#comments) showed English consent text when the organizer left the privacy link text blank. | Resolved. [Ticket 13](../.scratch/frontend-modernization/issues/13-privacy-labels.md#resolution) verifies localized labels, previews and destinations. [Setup warnings](localization.md) flag missing English site content. |
| 6 · Security and Privacy · R4 | **Confirmed bug.** [Subscriber CSVs](export-characterization.md#subscriber-export-rule) expose counted opt-ins before email verification. | Resolved in [ticket 18](../.scratch/security-privacy/issues/18-subscriber-exports.md#resolution). Require verification for subscriber addresses in all modes. Update full, incremental and concurrent export checks. Preserve [prompt counter feedback](verification.md#counter-feedback) independently. |
| 6 · Security and Privacy · R4 | Counted unconfirmed opt-ins appeared in subscriber searches. | Resolved in [ticket 17](../.scratch/security-privacy/issues/17-subscriber-search.md#resolution). [Show only confirmed opt-ins in subscriber lists and searches](search-characterization.md#subscriber-visibility-decision). Report outstanding confirmations separately and preserve counted participant visibility. |
| 6 · Security and Privacy · R2 | [Simultaneous submissions](concurrency.md) created two pending records and two messages. The validator can disclose prior participation. | Resolved in [ticket 02](../.scratch/security-privacy/issues/02-duplicate-participation.md#resolution). [Silently ignore confirmed duplicates](concurrency.md#participation-rule). Allow only the first successful confirmation per request to take effect across all links. Test concurrent submission, resend, replay and distinct links. |
| 6 · Security and Privacy · R2 | [Repeat recipient selections](waves.md#repeat-recipient-selection) triggered redundant confirmation emails. | Resolved in [ticket 06](../.scratch/security-privacy/issues/06-recipient-waves.md#resolution). Require at least one new recipient for a new wave confirmation. Test mixed selections and deliver only to new recipients. |
| 6 · Security and Privacy · R2 | With mandatory verification, [later opt-in](retries.md) temporarily removed a verified participant from the count. | Resolved in [ticket 04](../.scratch/security-privacy/issues/04-newsletter-consent.md#resolution). Keep the verified signing counted. Require confirmation only for the new opt-in. [Remind once after three days and discard only the unconfirmed opt-in after fourteen days](maintenance-characterization.md#agreed-maintenance-rules). Check both counters and subscriber exports through confirmation or cleanup. |
| 6 · Security and Privacy · R2 | Maintenance skips signings that count immediately, including outstanding newsletter opt-ins. | Resolved in [ticket 05](../.scratch/security-privacy/issues/05-pending-deadlines.md#resolution). [Keep the signing counted](maintenance-characterization.md#agreed-maintenance-rules). Only an outstanding opt-in triggers one reminder after three days and removal of that opt-in after fourteen days. Test both immediate-count modes. |
| 6 · Security and Privacy · R4 | A limited member requesting subscribers received participant data instead. | Resolved in [ticket 16](../.scratch/security-privacy/issues/16-data-access.md#resolution). [Hide unauthorized subscriber controls and return HTTP 403](access-characterization.md#subscriber-access-decision) on direct requests. Verify no substitute file or download state changes. Preserve authorized participant access. |
| 6 · Security and Privacy · R4 | An earlier subscriber CSV remained accessible after unsubscribe and deletion. | Resolved in [ticket 19](../.scratch/security-privacy/issues/19-export-retention.md#resolution). [Delete server-side export files after 24 hours](withdrawal.md#export-retention-decision). Immediately revoke affected exports on unsubscribe or deletion. Preserve incremental history and test unaffected files. |
| 6 · Security and Privacy · R4 and R3 | The [deletion ticket](withdrawal.md#deletion-ticket-follow-up) retained the supporter's name and email. The owner notification did not arrive during the test. | Resolved in [ticket 13](../.scratch/security-privacy/issues/13-deletion-notice.md#resolution) and [ticket 14](../.scratch/security-privacy/issues/14-notice-batching.md#resolution). The [owner notice](withdrawal.md#owner-follow-up) omits personal data. Additional tickets for that owner trigger one [24-hour summary](withdrawal.md#deletion-notification-schedule). |
| 6 · Security and Privacy · R3 | A queued thank-you message was delivered after deletion. | Resolved in [ticket 11](../.scratch/security-privacy/issues/11-cancel-mail.md#resolution). [Cancel unsent signing mail](withdrawal.md#mail-cancellation-decision), including confirmed target deliveries, on deletion. Preserve the owner notice. Unsubscribe cancels only newsletter-related mail. |
| 6 · Security and Privacy · R4 | Unresolved deletion tickets retain the supporter's email address. | Resolved in [ticket 15](../.scratch/security-privacy/issues/15-deletion-follow-up.md#resolution). [Configure deadlines centrally](withdrawal.md#unresolved-deletion-tickets). Default to reminders on days 7 and 14, escalation on day 21 and removal of personal data on day 30. |
| 7 · Database and Performance · D1 | Intermittent HTTP 500 responses occurred during [submission](signing-measurements.md) and [confirmation](matched-measurements.md) under load. | [Investigation completed](signing-failures.md). The previous file cache reproduced both failures under controlled contention. Eight regular runs passed. Historical failures without matching traces remain unattributed. |

**Epic 8 · Operational Readiness · O1** should rerun the agreed checks in CI and review unresolved failures and privacy risks before release. A successful rerun must not hide a failed attempt.

## Epic 7 failure investigation and profiling

[Epic 7 issue 01](../.scratch/database-performance/issues/01-diagnose-signing-http-500.md) tracks the earlier findings and the additional cold and warm failures observed during Epic 5. The [controlled comparison](signing-failures.md#reproduced-file-cache-race) reproduced HTTP 500 responses before and after commit with the previous file cache. The existing Epic 6 handling passed under the same contention.

The maintainer could not recall comparable intermittent HTTP 500 responses in production. Two historical warm signing-only attempts returned HTTP 500 and a third lacked a recorded HTTP status. On recurrence, use the [request diagnostics](signing-failures.md#what-a-failure-tells-us) to compare signing, queue, delivery and counter state with successful controls.

Epic 7 established the [paired baseline](performance-baseline.md) and [verified the combined results](performance-checks.md#integrated-verification). The [self-hosted profiling checks](performance-checks.md#local-profiling) used synthetic requests only. Review privileges and capture handling before live use.

## Epic 3 export follow-up

Keep the [bounce information in subscriber exports](export-characterization.md#subscriber-export-rule). Ticket 18 corrected the swapped values without changing the CSV headers or their order. The [incremental export test](../test/characterization/increments.cjs) verifies both columns with distinct, nonempty values.

## Work packages

Each row is separately reviewable. The prerequisite column identifies the minimum evidence or environment needed. Apply isolation and privacy controls from the first package. Defer public deployment.

| Priority and package | Needs | Deliverable and acceptance criteria |
| --- | --- | --- |
| P0 L1 · Local isolation | None | Compose starts Nginx, PHP-FPM, MySQL, Memcached and a mail sink on Docker Desktop without shared networks, host home mounts or private services. Health checks pass. Only loopback is published. Verify blocked outbound mail, payments and provider traffic. Document PowerShell start, logs and project-only reset. |
| P0 L2 · Integration inventory and isolation | None | Record [integration boundaries](local-integrations.md) and disable live traffic locally. Epic 4 completes the deferred removals. |
| P0 L3 · Runtime feasibility | None | In a disposable build compare a time-limited historical boot attempt with a patched PHP 8.5 and Composer 2 trial. Capture solver conflicts, extensions, plugin load errors and audit results. Report each app and CLI separately. Choose the simplest runnable baseline. Stop historical reconstruction if obsolete infrastructure blocks it. |
| P0 L4 · Fresh database | L1 | Install a synthetic database twice from empty volumes. Compare tables, indexes, foreign keys, reserved identifiers, SQL modes and collation against generated SQL. Run the statistics task. Record a canonical schema for future migrations and test a forward migration and restore on disposable data. |
| P0 L5 · Asset baseline | None | Reproduce Grunt output in a pinned container, or document unavailable inputs and pin equivalent replacements. Two clean builds produce matching runtime files. Check signing, dashboard and pledge assets for missing paths. |
| P0 L6 · First working checkout | L1, L3, L4, L5 | Integrate the selected baseline. Generate local config and secrets. From a clean checkout run documented setup, log in, create a campaign, action and widget, embed it, sign and confirm via the sink. Verify CLI cache clear, local reset and repeat. Record workarounds. |
| P1 T1 · Signing characterization | L6 | Automate the [validation matrix](security.md), pending retries, opt-in changes, wave handling where retained, reminders and deletion boundaries. Assert database state, search terms, counters, quotas and sink messages. Include two simultaneous requests. |
| P1 T2 · Admin and export characterization | L6 | Browser tests cover login, creation, translation, embedding and screenshots. Test two campaigns, separate widget owners, unauthorized users, filtered search, full and incremental exports. Compare row identities and verify no overlap between increments. |
| P1 T3 · Measurement baseline | L6 | Adapt `test/stresstest/signing-workflow.jmx` and `widgets.csv` to synthetic local widget IDs. Verify JS, page, POST and confirmation with database assertions. Capture the measurement set below. Prove normal environments never return stress codes. |
| P1 R1 · Supported runtime | L3, T1, T2 | Promote the tested FriendsOfSymfony1 stack and lockfile, fixing only demonstrated incompatibilities. If L6 already required PHP 8.5, finish hardening that build. Verify clean install, platform requirements, audit, CLI, both apps, Guard, locale data, tagging, mail, generated models and tests. Record any unresolved advisories. |
| P1 R2 · Verification safety | T1 | Separate confirmation, unsubscribe and deletion credentials. Verify safe previews, explicit consent, expiry, atomic replay handling and redacted logs via real local routing. No duplicate side effects under concurrency. |
| P1 R3 · Mail reliability | T1 | Keep the database queue and cron worker. Verify [five retries for temporary failures](security.md#mail-retry-decision), cancellation, observable terminal failures and handling of uncertain delivery. Exercise rejection, interruption and overlap. |
| P1 R4 · Privacy and access | T2 | Run the security checklist against session, permission, cache, HTML, CSRF, export and retention boundaries. Prove isolation across users and hosts, including private error responses. Record remaining risks and block release on unresolved sensitive exposure. |
| P1 L7 · Legacy removal | L2, R1, T2 | [Remove retired integrations](../.scratch/legacy-removal/spec.md) individually. Verify retained workflows and the cleaned schema in tickets 01–10. |
| P1 L8 · Migration baseline | L7 | [Consolidate historical migrations](../.scratch/legacy-removal/issues/11-consolidate-migrations.md) after cleanup. Verify two fresh installations, a forward migration and restoration. |
| P2 A1 · Modern assets | L5, T2, L8 | Replace Node Sass and napa in separate changes, retain Grunt where practical, then update one browser library at a time. Compare screenshots and embed behavior on a separate host page. Review dependency audits and licenses. |
| P2 D1 · Measured optimization | T3, R1, L8 | Compare baseline and candidate under identical limits. Capture query plans for search, counts, downloads and pending jobs. Change one measured bottleneck per experiment. Keep only changes with equivalent results and acceptable write, storage and tail latency costs. |
| P2 D2 · OpenTelemetry | D1 | Verify optional PHP telemetry and local Grafana dashboards for signing, delivery and database and cache activity. Test privacy, installation-wide trace pacing, outage isolation and measured overhead against D1. |
| P3 O1 · Operational readiness | Retained workflows passing | Automate clean CI build and tests. Rehearse backup, restore, forward upgrade and rollback. Document supported versions, secrets, monitoring, dependency updates and remaining risks. Review release separately. |

If historical PHP cannot boot, record the minimal compatibility changes needed for L6 as an explicit exception to baseline comparison. Characterize the first runnable version and label missing historical evidence.

## Measurement protocol

Use the same synthetic distribution, machine limits, cache configuration, concurrency and run duration for each comparison. Test cold and warm caches, minimal, typical and extended forms, duplicates, verification and retained action kinds. Compare isolated bursts with simultaneous filtered searches and exports. Count reads, writes, transaction boundaries and SQL time by request. Record completed signings/s, requests/s, p50/p95/p99, errors, cache hits and invalidations, queue lag, PHP peak memory, host CPU, RAM and disk I/O. Report actual results separately from expectations. Varnish plus Memcached and a shared 4 GB budget are optional historical comparisons.

## Decisions to revisit only when relevant

- A form stays open while an organizer edits the action. Test submission against current terms, fields and closing dates. The maintainer confirmed that wording changes alone should leave an open form usable.
- Confirm which action types and integrations still provide product value before investing in replacements. No integration is required solely for historical compatibility.
- Determine actual query counts, effective cache storage and invalidation under load, and the smallest viable extension set through L3, L6 and T3.
