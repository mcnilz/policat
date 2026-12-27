# Epic 6 · Security and Privacy

**Status:** ready-for-agent

**Blocked by:** None. T1 and T2 are complete.

## Problem Statement

A supporter can lose a counted signing while adding a newsletter subscription. A mail preview can act on their behalf. Someone submitting their address can learn that they participated. An organizer can download an unconfirmed address, and an old download can still disclose it after withdrawal. Deleting a signing can leave mail on its way to the supporter while the data owner misses the request to remove external copies.

These failures matter even on a small self-hosted installation. A single address, search result or email hash can reveal a political preference. Owners need to know which requests still require action and operators need to distinguish failed delivery from an uncertain outcome.

## Solution

Let supporters participate once per action, confirm each new choice deliberately and withdraw it safely. Keep the public count independent of newsletter consent. Give each data owner access only to eligible records, revoke affected downloads immediately and follow up on external copies through the authenticated dashboard. Make mail delivery recoverable and observable without disclosing supporter details.

## User Stories

1. As a supporter, I want a link preview to leave my choices untouched, so that a mail scanner cannot act for me.
2. As a supporter, I want to see the action and purpose before confirming, so that I understand what I authorize.
3. As a supporter, I want separate unsubscribe and deletion links, so that leaving a newsletter cannot erase my signing.
4. As a supporter, I want expired or used links to have no further effect, so that an old message cannot change my choices.
5. As a supporter, I want a resend to leave my earlier valid link usable, so that I can open either message first.
6. As a supporter, I want simultaneous submissions to produce one participation and one initial email, so that a double click has no extra cost.
7. As a supporter, I want the same public reply for a new or already confirmed signing, so that strangers cannot learn whether I participated.
8. As an organizer, I want one participation per address across translations and widgets of my action, so that totals remain meaningful.
9. As a supporter, I want prompt counter feedback when my signing qualifies, so that I can see my contribution.
10. As a participant, I want to add a newsletter subscription later without losing my verified signing, so that my participation survives an unanswered email.
11. As a participant, I want a single reminder about an outstanding opt-in, so that I can finish it without repeated prompts.
12. As a participant, I want an abandoned opt-in to lapse independently, so that my counted signing survives.
13. As a supporter, I want a repeat recipient selection ignored, so that I receive no redundant confirmation.
14. As a supporter, I want a mixed selection to reach only new recipients after confirmation, so that previous recipients receive no duplicates.
15. As an organizer, I want replay to leave delivery and quota unchanged, so that I pay only for intended actions.
16. As an operator, I want temporary delivery failures retried on a bounded schedule, so that short outages are recoverable.
17. As an operator, I want permanent failures and uncertain acceptance reported separately, so that I can investigate without resending blindly.
18. As an operator, I want overlapping workers to recover interrupted work safely, so that one message has one active sender.
19. As a supporter, I want deletion to stop all unsent signing mail, so that even scheduled target messages stop.
20. As a participant, I want unsubscribe to stop newsletter mail alone, so that unrelated action deliveries continue.
21. As an operator, I want permanent bounces to suppress delivery, so that undeliverable addresses receive no further attempts.
22. As an administrator, I want control over deletion of unverified hard bounces, so that I can apply the installation policy consistently.
23. As a data owner, I want only confirmed subscriptions in subscriber lists, searches and exports, so that I can use them for their intended purpose.
24. As a data owner, I want a separate outstanding confirmation total, so that I can track progress without seeing unconfirmed subscriber details.
25. As an authorized organizer, I want counted participants and their verification status visible, so that I can reconcile participation independently.
26. As a widget owner, I want ownership enforced on every download, so that another organization cannot retrieve my records.
27. As a limited member, I want only authorized controls and a clear denial for restricted requests, so that I cannot mistake participant data for subscribers.
28. As a data owner, I want newly eligible addresses exactly once in the next increment, so that earlier exports cannot cause omissions or duplicates.
29. As a data owner, I want correctly labelled bounce information, so that I can interpret delivery failures.
30. As a supporter, I want affected exports revoked on withdrawal, so that existing links cannot reveal withdrawn data.
31. As a data owner, I want short-lived files and durable incremental history, so that cleaning up a file does not reset my next export.
32. As a data owner, I want a dashboard ticket for each deletion, so that I can remove copies from downloads and mailing lists.
33. As a data owner, I want the first notice immediately and subsequent requests summarized, so that I can act promptly without a flood of mail.
34. As an administrator, I want configurable reminders, escalation and anonymization, so that an unresolved ticket cannot retain an address indefinitely.
35. As a supporter, I want notices to omit my personal details, so that handling my request does not distribute another copy.
36. As a collaborating organization, I want to combine counts without gaining access to identities, so that we can run a joint action safely.
37. As a signed-in user, I want account and session changes protected, so that another site or a former session cannot exercise my permissions.
38. As a visitor, I want private responses isolated across users and hosts, so that caches and errors cannot expose my activity.
39. As an administrator, I want local registration and signing protection, so that I can limit automation without sending visitors to Google.
40. As a supporter, I want ordinary signing and legitimate retries to work without a visible challenge by default, so that protection does not obstruct participation.

## Implementation Decisions

Keep the two Symfony applications, shared MySQL database, database mail queue and bounded CLI jobs. Deliver R2, R3 and R4 as separately reviewable changes. Preserve translations, embedding, ownership and retained public contracts except for the explicit safety changes below.

### R2 · Verification safety

- Replace predictable codes with securely random, purpose-bound credentials. Protect stored credentials, bind each to the intended signing and specific request or wave, and enforce explicit expiry at use even before cleanup. Update generated links, routing at both layers, forms, templates and persistence together. Keep public widget version hashes separate.
- GET and HEAD must be harmless. Require an explicit, protected submission for confirmation, unsubscribe and deletion. Reject wrong-purpose, mismatched, expired and superseded requests without disclosing participation. Prevent secrets escaping through redirects, referrers, logs, traces and diagnostics.
- Enforce one participation per action and email across widgets and languages. Concurrent identical submissions produce one pending signing and one initial confirmation where verification is required. Silently ignore unchanged confirmed repeats with the normal neutral response, preserving data and sending nothing.
- A legitimate resend for an unchanged pending request may create another valid link. Atomically accept the first successful confirmation across all its links. Couple durable state and queued work so replay or recovery cannot repeat counts, quota, thank-you mail, target delivery, scheduling or newsletter handoff. A later opt-in or new wave has its own confirmation scope.
- Preserve the three verification modes. Required signings start pending. Both other modes count immediately. Only-if-subscribing skips validation mail without opt-in. Preserve the optional verification mail in no-requirement mode. Track counting, email verification and confirmation of the current newsletter choice independently.
- Keep pending reminder and removal thresholds strictly beyond three days since update and fourteen days since creation respectively. Remind once. For counted signings, only an outstanding opt-in triggers one reminder after three days and removal of that choice after fourteen days from its request. Stop follow-up on confirmation or withdrawal. Never demote an existing verified signing for a later opt-in.
- For email-to-list and pledge actions, ignore all-repeat selections, reject invalid selections without effects and confirm only new recipients in a mixed selection. Keep fixed-recipient email actions and ordinary petitions distinct.
- Replace Google reCAPTCHA with self-hosted rate limits and honeypots while maintaining registration protection throughout. Allow centrally configured additional local CAPTCHA checks. Keep ordinary signing challenge-free by default.

### R3 · Mail reliability

- Retain queued work until transport acceptance or a recorded terminal outcome. Prevent overlapping sends and recover interrupted work known to be unsent. Record uncertain acceptance separately for review without automatic resend. Expose safe counts and failure categories to operators.
- After the initial attempt, retry temporary failures at most five times, waiting 1, 5, 15, 60 and 240 minutes after successive failures. Remove accepted work from the queue. Surface permanent rejection and exhausted retries as terminal failures. Polling alone consumes no attempts.
- Recheck cancellation before scheduling, sending and retrying. Deletion cancels all unsent signing deliveries including confirmed waves, target messages, reminders and thank-you mail. Preserve the owner notice. Unsubscribe cancels only newsletter-related work.
- Keep authenticated bounce webhooks optional. Suppress further mail to permanently undeliverable addresses. If hard-bounce deletion is enabled, remove unverified signings and decrement the count once only if counted. Otherwise record the event and retain the signing. Always retain verified signings, including those awaiting a later opt-in.
- Trace deletion notices through transport acceptance. Notify each responsible owner immediately on their first ticket. Send one summary at the end of that owner's fixed 24-hour window only if additional tickets arrived. Use a generic authenticated dashboard link and omit supporter data from all notices, reminders and escalations.

### R4 · Privacy and access

- Require a counted signing, verified address, confirmed current opt-in and appropriate ownership for subscriber lists, search, full and incremental exports and newsletter handoff. Report outstanding confirmations separately within scope. Preserve counted participant visibility and verification status under distinct participant permissions.
- Hide unauthorized subscriber controls. Return HTTP 403 for direct unauthorized subscriber requests without participant fallback, file creation, download records or incremental changes. Recheck permissions on retrieval. Enforce campaign, action, target list and widget boundaries. Preserve API v2 partner counts and check list and email-hash permissions independently.
- Preserve CSV headers and order. Map bounce_error and bounce_related_to to their respective values. An intervening export must leave a subsequently confirmed subscription eligible exactly once in the next increment.
- Revoke affected files immediately on unsubscribe or deletion. Keep unaffected files available within their lifetime. Deny access at 24 hours from creation and remove expired server files. Preserve incremental history independently of file availability. Apply current permissions and eligibility to fresh exports.
- Remove deleted signings and derived search data. Create one immediately visible ticket per actual deletion request for external cleanup. Retain only the email as supporter identification. Closing deletes the ticket and stops follow-up. Configure deadlines centrally from individual ticket creation. Default to owner reminders on days 7 and 14, administrator escalation on day 21 and removal of all personal data on day 30 while retaining unresolved, escalated status.
- Review Guard authentication, password checks and reset, session renewal and invalidation, CSRF coverage for state changes, widget input and output, HTML sanitization, redirects, uploads and query parameterization. Preserve sessionless embeds. Restrict secrets and keep development and stress behavior out of public routes.
- Allow shared caching only for proven public responses. Bypass shared caches and require no-store for sensitive routes including administration, exports, link handling, mutations and private errors. Document retention, access, cleanup and residual exposure by store, including hashes, search terms, queued mail, caches, logs and backups. Block release on unresolved sensitive exposure.

## Testing Decisions

- Extend the existing isolated characterization runner. Drive real browser and HTTP requests through local routing, run actual CLI workers in cron order and reconcile observable responses, downloads, read-only MySQL state and Mailpit deliveries. Use synthetic identities, local transport faults and no external delivery, payment or provider traffic. Assert outcomes independently of internal class structure, SQL shape or worker implementation.
- Extend verification, retries, concurrency and waves across all six mode and opt-in combinations, multiple widgets and locales. Compare sequential controls with measured PHP overlap. Exercise previews, invalid binding, expiry, resend in both link orders, same-link and distinct-link races, replay and interrupted transitions. Check exact recipients, counts, terms, quota, export eligibility and time to public counter refresh.
- Reuse maintenance clock and bounded batches for just before, at and after deadlines, repeated runs, confirmation and withdrawal. Test both immediate-count modes with and without consent and later opt-in on a verified signing. Verify old links cannot revive discarded choices.
- Exercise the real mail worker with isolated temporary refusal, recovery, permanent rejection, exhaustion, interruption before and around acceptance, overlapping workers and cancellation between attempts. Check due times, visible outcomes and actual recipient multiplicity. Replay synthetic bounce events for both settings across pending, counted unverified and verified signings.
- Strengthen access, search, export, incremental and concurrent scenarios across two campaigns, separate widget owners, limited and unrelated users. Check pagination, exact row identities, scoped totals, distinct nonempty bounce values, intervening downloads, disjoint increments and unchanged state on denial. Replace historical allowances for known bugs with required outcomes.
- Extend withdrawal before scheduling and after queueing with repeated requests, an unaffected control, old download links, fresh exports and the 24-hour boundary. Verify ticket contents and closure, two independent owners, no empty summary, fixed batching deadlines, configurable follow-up, redaction and actual delivery of generic notices.
- Exercise login, reset, logout, role changes, direct routes, API permissions and protected mutations through the same local boundary. Use isolated synthetic API fixtures while retaining default external isolation. Compare cold and warm responses across hosts, cookies, identities, locales, widgets and methods, including errors. Inspect headers, redirects and captured diagnostics for synthetic markers. Verify local protection, legitimate retries and absence of Google requests.
- For SQL, index, counter or cache changes, repeat matched cold and warm signing alone and alongside search and export. Record SQL work, invalidations, tail latency, errors and resource cost. Reconcile failed attempts separately. Verify fresh installation, forward migration and restore for schema changes.

## Out of Scope

Production deployment, historical data or credential conversion, a new queue service, a framework rewrite, UI redesign, live integrations and performance tuning belong outside this epic. PoliCAT cannot recall accepted mail or erase copies already downloaded by third parties. The owner ticket covers that follow-up. Epic 7 owns the intermittent signing failure investigation. Epic 8 owns operational rehearsal and release review.

## Further Notes

The [modernization plan](../../docs/modernization-plan.md#epic-2-findings-to-address) links the reproductions. Follow the [security checklist](../../docs/security.md), [integration decisions](../../docs/local-integrations.md), [participation rules](../../docs/concurrency.md#participation-rule), [maintenance rules](../../docs/maintenance-characterization.md#agreed-maintenance-rules) and [withdrawal decisions](../../docs/withdrawal.md). The missing owner notice has no established cause.

Administrators configure three global link lifetimes independently. The maintainer chose defaults of 14 days from the request for confirmation, and 90 days from dispatch for each unsubscribe and deletion link. Resending a confirmation does not extend its deadline. Ignore edits to consent wording alone on already open forms. Keep current field, required consent and closing date checks. Record verified outcomes and residual risks before closure.

## Resolution

All 25 tickets are complete. [Ticket 25](issues/25-privacy-verification.md#resolution) records integrated local verification. See the [retention inventory](../../docs/security.md#retention-and-release-checks), [failed attempts and reruns](../../docs/security.md#integrated-verification) and outstanding deployment checks. Release review remains separate.
