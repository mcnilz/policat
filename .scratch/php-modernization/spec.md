# Epic 3 · PHP Modernization

**Status:** ready-for-agent

## Problem Statement

Contributors following the project’s Composer requirements get a PHP 7.2 dependency set that failed its audit. The working local environment uses a separate PHP 8.5 trial manifest and lock. A successful local build therefore gives maintainers little assurance that the published dependencies can run PoliCAT.

Organizers also cannot reliably download their data. On strict MySQL, participant downloads fail during creation and campaign subscriber downloads fail during CSV preparation. Existing checks can pass while reporting both failures. Organizers need usable files with the right people and fields, and supporters need their addresses to remain within the agreed ownership boundaries.

## Solution

Make the proven PHP 8.5 stack the single supported installation for administration, embedded widgets and scheduled tasks. Verify it from a clean checkout. Restore full downloads for campaigns, actions and widgets and incremental downloads for actions under the default strict database settings. Require the existing checks to demonstrate that authorized users receive complete files and other users cannot access them.

## User Stories

1. As a contributor, I want one authoritative Composer lockfile, so that my installation matches the tested build.
2. As a contributor, I want to start from empty volumes without preinstalled packages, so that I can reproduce a setup failure.
3. As a maintainer, I want missing extensions identified for both web requests and CLI tasks, so that a working shell cannot conceal a broken web application.
4. As a maintainer, I want dependency audit findings and compatibility warnings recorded separately, so that I can assess outstanding risks.
5. As an operator, I want to discover and run cache, statistics and mail tasks, so that routine maintenance still works.
6. As a contributor, I want generated Doctrine models to work against a fresh schema, so that regeneration does not undo a runtime fix.
7. As an organizer, I want to log in and retain my campaign permissions across requests, so that I can manage my actions safely.
8. As an organizer, I want to create and translate an action and embed its widget, so that supporters can use it on another site.
9. As a supporter, I want localized form choices and validation to work, so that I can submit accurate information in my language.
10. As a supporter, I want to receive a readable confirmation message and follow its link, so that I can complete participation.
11. As an organizer, I want a previously loaded widget to show the updated count after confirmation, so that visitors see current progress.
12. As an organizer, I want to filter participants and inspect their status, so that I can check who took part.
13. As a campaign administrator, I want one participant CSV across multiple actions, so that I can report campaign participation.
14. As an action manager, I want an action CSV to include eligible participants from independently owned widgets, so that my totals cover the whole action.
15. As a widget owner, I want participant and subscriber files limited to my widget, so that I can use my own data independently.
16. As a supporter, I want participant files to omit raw email addresses, so that participation alone does not disclose my address.
17. As a data owner, I want only the opt-ins I own in subscriber files, so that I can respect the scope of consent.
18. Epic 3 reproduced the historical inclusion of counted unverified opt-ins and exclusion of pending signings. The maintainer subsequently classified pre-verification disclosure as a [bug](../../docs/export-characterization.md#subscriber-export-rule).
19. As a limited campaign member, I want to download permitted participant data, so that I can report results without subscriber access.
20. As an organizer, I want only my account to process and retrieve files I requested, so that another session belonging to a different user cannot take over a download.
21. As an action manager, I want separate participant and subscriber download histories, so that taking one increment leaves the other available.
22. As an action manager, I want to see when no new rows are available, so that I avoid importing duplicates.
23. As an action manager, I want successive increments to reconcile with a full file, so that I can detect missing or repeated records.
24. As a maintainer, I want a failed authorized download to fail the regression suite, so that a green run means the files were checked.

## Implementation Decisions

- Promote the tested FriendsOfSymfony1 Symfony 1, Doctrine 1 and SwiftMailer packages with Composer 2 and patched PHP 8.5. Use the project manifest and lock for clean installs and the local image. Preserve the vendor layout. Retire the duplicate trial inputs and update build contexts, framework asset references and instructions. Keep historical evidence reproducible by revision.
- Start from the tested versions. Explain any lock changes with a reproduced incompatibility or audit finding. Keep audit and platform checks enabled. Check callers and configuration for omitted payment and profiling packages. Keep live integrations disabled.
- Preserve both Symfony applications, shared database, CLI tasks, tracked plugins and project overrides. Check autoloading, Guard, FormExtra, locale data including Malagasy and extra countries, cache tagging, mail rendering and Doctrine generation. Trace discrepancies back to the schema and generator before changing generated output. Keep mechanical dependency changes separate from behavior fixes.
- Reproduce the two failures independently. Trace the participant flag from the request through Doctrine to the integer subscriber column. Persist both modes unambiguously under strict MySQL. Keep the existing schema and SQL modes.
- Campaign preparation has no single action. Produce consistent headers and rows without requiring one. Preserve action-specific referral fields where applicable. Check both participant and subscriber campaign files after creation succeeds.
- Preserve existing routes, paging, ownership checks, participant email hashes, subscriber address eligibility and independent action download marks. A limited member must never receive subscriber addresses. Record the observed participant fallback without deciding a new access policy.
- Keep synthetic data, generated secrets, isolated services and the local mail sink. Publish only redacted results. Record unresolved advisories, deprecations, affected workflows and reproduction steps. A failed audit remains a failed check.

## Testing Decisions

- Extend the existing Compose lifecycle and Epic 2 HTTP and browser scenarios. Assert observable results through real requests, files, durable state and sink messages. Avoid assertions about framework calls or internal class structure.
- Repeat the Epic 1 clean checkout with an uncached image build and empty volumes. Validate Composer metadata, install from the lock without rewriting it, check actual platform requirements, audit dependencies and verify CLI and FPM extensions. Initialize the schema, check generated model reads and writes, run task discovery, cache clear and statistics, then repeat setup after a project-only reset.
- Run all twelve regular Epic 2 functional scenarios. Compare outcomes with the baseline, including known observations. Exercise Guard sessions, localized forms, cross-host embedding, submission, confirmation through local mail, warm widget refresh, search and maintenance. Check that warnings do not corrupt HTTP, CSV or CLI output.
- Strengthen access, full export and incremental checks on strict MySQL. Fail on creation or preparation errors for authorized downloads. Diagnostic runs with relaxed SQL cannot satisfy acceptance. Verify browser and direct retrieval and deny processing and retrieval by every other fixture account without disclosing rows or changing state.
- Compare parsed row identities, multiplicities, widget assignments, status, verification and address fields. In the existing full fixture expect 14 participants and three owned subscribers for North, 12 and two for Park, four and two per independent widget, and three and two for South. Check headers against row widths and exclude pending records.
- For Park, require 12 then two participants and two then one subscribers in separate increments. Check history counts and no immediate repeat offer. Reverse download order after additions. For each scope require disjoint identities and equality with the full file at the same cutoff. Keep referral display and mail re-export observations separate.
- If SQL, indexes, counters or caching change, repeat the matched cold and warm signing comparison with and without concurrent search and export. Report failures, durable counts, SQL, invalidations, tail latency and resource costs.

## Out of Scope

Historical installation migration, a framework rewrite, broad dependency or plugin replacement, frontend modernization, live provider activation, new export formats or scopes, and changes to consent, retention, verification, mail retry or referral eligibility policy. Load failure diagnosis, performance tuning, CI rollout and deployment remain separate work.

## Further Notes

R1 builds on L3, T1 and T2. Epic 1 already booted PHP 8.5. Epic 2 observed nine participant creation failures and two campaign subscriber preparation failures on strict MySQL. Relaxing strict mode still left all four campaign preparations failing. Preserve that historical baseline and publish fresh results separately.

See the [modernization plan](../../docs/modernization-plan.md), [local setup](../../docs/local-development.md), [characterization baseline](../../docs/characterization-baseline.md), [access matrix](../../docs/access-characterization.md), [full downloads](../../docs/export-characterization.md) and [incremental downloads](../../docs/incremental-exports.md).

## Resolution

All seven tickets are verified. PoliCAT installs the tested PHP 8.5 dependencies from the root lock and passes the clean initialization, maintenance and localized signing checks. Both full download modes and the separate action increments pass on strict MySQL. See the [verification record](../../docs/php-modernization.md) for reproduction steps, failed attempts, results and remaining observations.
