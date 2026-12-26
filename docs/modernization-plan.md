# Modernization plan

See [local development](local-development.md) for executable checks and results after Phase 0.

**Phase 0 completed static discovery at `5c64998` on 26 December 2026.** See [architecture](architecture.md), [dependency checks](dependencies.md) and [signing and privacy](security.md) for the initial assessment. Epics 1 and 2 established a runnable local stack, [characterization results](characterization-baseline.md) and [matched measurements](matched-measurements.md).

Martin confirmed there is no installed system to migrate and no mandatory legacy integration. Prefer clean installation and pragmatic removal. Keep campaign creation, localized actions, embedding, signing, verification, ownership, search and export as the proposed first working path. Preserve the monolith and efficient implementation. Evaluate other features individually. No historical database replay, credential conversion, queue conversion or external client compatibility project is required.

## Epic checklist

- [x] **[Epic 1 · Local Development](../.scratch/local-development/spec.md)** (L1, L2, L3, L4, L5, L6)
- [x] **[Epic 2 · Characterization Tests](../.scratch/characterization-tests/spec.md)** (T1, T2, T3)
- [ ] **[Epic 3 · PHP Modernization](../.scratch/php-modernization/spec.md)** (R1)
- [ ] **Epic 4 · Frontend Modernization** (A1)
- [ ] **Epic 5 · Security and Privacy** (R2, R3, R4)
- [ ] **Epic 6 · Database and Performance** (D1)
- [ ] **Epic 7 · Operational Readiness** (O1)

Link each epic title to its spec when published. Track partial progress in the [individual tickets](agents/issue-tracker.md). Check an epic in the same commit that closes its verified spec. Reopen the checkbox if an outcome becomes outstanding again.

## Epic 2 findings to address

The following work remains open. Epic 2 recorded the behavior, including failures that the characterization scenarios allow. Use the linked reproductions to verify each change and turn agreed outcomes into regression checks.

| Epic and work package | Finding | Follow-up and verification |
| --- | --- | --- |
| 3 · PHP Modernization · R1 | [Participant exports and campaign CSV preparation](export-characterization.md) returned HTTP 500. | Investigate the Doctrine integer conversion and the missing action in campaign preparation separately. Verify authorized full and [incremental downloads](incremental-exports.md) on strict MySQL without the diagnostic override. Check file contents and denied access. Preserve export eligibility for counted, unverified opt-ins. |
| 4 · Frontend Modernization · A1 | The [German widget](../.scratch/characterization-tests/issues/08-capture-localized-administration-and-widget-workflows.md#comments) showed English consent text when the organizer left the privacy link text blank. | Agree on the localized fallback. Check the English and German embeds with blank and custom text, including the consent label and link. |
| 5 · Security and Privacy · R2 | [Simultaneous submissions](concurrency.md) for one identity created two pending records and two messages. | Exercise both distinct links as well as replay of one link. Prevent duplicate participation and duplicate side effects under overlap while preserving legitimate sequential retries. |
| 5 · Security and Privacy · R2 | With mandatory verification, [later opt-in](retries.md) temporarily removed a verified participant from the count. | **Open product decision.** Decide whether participation should stay counted until the new opt-in is confirmed. Record the decision beside the finding before asserting a rule. Check verification, subscription and both counters independently. |
| 5 · Security and Privacy · R4 and R3 | [Deletion](withdrawal.md) left an earlier CSV accessible and identity data in a ticket. A queued thank-you message was delivered afterwards. | R4 owns the retention and file-access decision. R3 owns queued mail handling and investigation of the missing owner notification. Agree what to retain, revoke or cancel, then verify repeated deletion against unsubscribe and an unaffected control. |
| 6 · Database and Performance · D1 | Intermittent HTTP 500 responses occurred during [submission](signing-measurements.md) and [confirmation](matched-measurements.md) under load. | Diagnose before tuning. Repeat cold and warm runs with and without concurrent search and export. Keep failed attempts, reconcile durable counts and trace the failing request with redacted diagnostics. The cause is unknown. |

**Epic 7 · Operational Readiness · O1** should rerun the agreed checks in CI and review unresolved failures and privacy risks before release. A successful rerun must not hide a failed attempt.

## Work packages

Each row is separately reviewable. The prerequisite column identifies the minimum evidence or environment needed. Apply isolation and privacy controls from the first package. Defer public deployment.

| Priority and package | Needs | Deliverable and acceptance criteria |
| --- | --- | --- |
| P0 L1 · Local isolation | None | Compose starts Nginx, PHP-FPM, MySQL, Memcached and a mail sink on Docker Desktop without shared networks, host home mounts or private services. Health checks pass. Only loopback is published. Verify blocked outbound mail, payments and provider traffic. Document PowerShell start, logs and project-only reset. |
| P0 L2 · Remove obsolete integrations | None | Inventory Facebook, PayPal and billing, OpenECI, list providers, incoming APIs, profiling and external scripts. Trace routes, templates, jobs, credentials, tables and packages. Record keep/remove decisions. Deliver one removal per change with checks for dangling callers and retained core behavior. |
| P0 L3 · Runtime feasibility | None | In a disposable build compare a time-limited historical boot attempt with a patched PHP 8.5 and Composer 2 trial. Capture solver conflicts, extensions, plugin load errors and audit results. Report each app and CLI separately. Choose the simplest runnable baseline. Stop historical reconstruction if obsolete infrastructure blocks it. |
| P0 L4 · Fresh database | L1 | Install a synthetic database twice from empty volumes. Compare tables, indexes, foreign keys, reserved identifiers, SQL modes and collation against generated SQL. Run the statistics task. Record a canonical schema for future migrations and test a forward migration and restore on disposable data. |
| P0 L5 · Asset baseline | None | Reproduce Grunt output in a pinned container, or document unavailable inputs and pin equivalent replacements. Two clean builds produce matching runtime files. Check signing, dashboard and pledge assets for missing paths. |
| P0 L6 · First working checkout | L1, L3, L4, L5 | Integrate the selected baseline. Generate local config and secrets. From a clean checkout run documented setup, log in, create a campaign, action and widget, embed it, sign and confirm via the sink. Verify CLI cache clear, local reset and repeat. Record workarounds. |
| P1 T1 · Signing characterization | L6 | Automate the [validation matrix](security.md), pending retries, opt-in changes, wave handling where retained, reminders and deletion boundaries. Assert database state, search terms, counters, quotas and sink messages. Include two simultaneous requests. |
| P1 T2 · Admin and export characterization | L6 | Browser tests cover login, creation, translation, embedding and screenshots. Test two campaigns, separate widget owners, unauthorized users, filtered search, full and incremental exports. Compare row identities and verify no overlap between increments. |
| P1 T3 · Measurement baseline | L6 | Adapt `test/stresstest/signing-workflow.jmx` and `widgets.csv` to synthetic local widget IDs. Verify JS, page, POST and confirmation with database assertions. Capture the measurement set below. Prove normal environments never return stress codes. |
| P1 R1 · Supported runtime | L3, T1, T2 | Promote the tested FriendsOfSymfony1 stack and lockfile, fixing only demonstrated incompatibilities. If L6 already required PHP 8.5, finish hardening that build. Verify clean install, platform requirements, audit, CLI, both apps, Guard, locale data, tagging, mail, generated models and tests. Record any unresolved advisories. |
| P1 R2 · Verification safety | T1 | Separate confirmation, unsubscribe and deletion credentials. Verify safe previews, explicit consent, expiry, atomic replay handling and redacted logs via real local routing. No duplicate side effects under concurrency. |
| P1 R3 · Mail reliability | T1 | Exercise transport rejection, worker interruption and overlap. Verify bounded retries, observable terminal failures, no silent loss and documented handling of uncertain delivery. Keep cron unless evidence requires more. |
| P1 R4 · Privacy and access | T2 | Run the security checklist against session, permission, cache, HTML, CSRF, export and retention boundaries. Prove isolation across users and hosts, including private error responses. Record remaining risks and block release on unresolved sensitive exposure. |
| P2 A1 · Modern assets | L5, T2 | Replace Node Sass and napa in separate changes, retain Grunt where practical, then update one browser library at a time. Compare screenshots and embed behavior on a separate host page. Review dependency audits and licenses. |
| P2 D1 · Measured optimization | T3, R1 | Compare baseline and candidate under identical limits. Capture query plans for search, counts, downloads and pending jobs. Change one measured bottleneck per experiment. Keep only changes with equivalent results and acceptable write, storage and tail latency costs. |
| P3 O1 · Operational readiness | Retained workflows passing | Automate clean CI build and tests. Rehearse backup, restore, forward upgrade and rollback. Document supported versions, secrets, monitoring, dependency updates and remaining risks. Review release separately. |

If historical PHP cannot boot, record the minimal compatibility changes needed for L6 as an explicit exception to baseline comparison. Characterize the first runnable version and label missing historical evidence.

## Measurement protocol

Use the same synthetic distribution, machine limits, cache configuration, concurrency and run duration for each comparison. Test cold and warm caches, minimal, typical and extended forms, duplicates, verification and retained action kinds. Compare isolated bursts with simultaneous filtered searches and exports. Count reads, writes, transaction boundaries and SQL time by request. Record completed signings/s, requests/s, p50/p95/p99, errors, cache hits and invalidations, queue lag, PHP peak memory, host CPU, RAM and disk I/O. Report actual results separately from expectations. Varnish plus Memcached and a shared 4 GB budget are optional historical comparisons.

## Decisions to revisit only when relevant

- A form stays open while an organizer edits the action. Test submission against current terms, fields and closing dates. Decide how to handle changed consent text before changing hash behavior.
- Confirm which action types and integrations still provide product value before investing in replacements. No integration is required solely for historical compatibility.
- Determine actual query counts, effective cache storage and invalidation under load, and the smallest viable extension set through L3, L6 and T3.
