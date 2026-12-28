# Signing, privacy and delivery

Historical observations at `5c64998` are followed by local checks and implementation notes. Deployment controls require separate verification. Treat participation, email hashes, search keywords, exports and queued messages as sensitive because they can identify people and reveal political preferences.

## Supporter links in Epic 6

Administrators set global lifetimes in **Supporter link lifetimes** under Settings. Enter whole days from 1 to 36500. Confirmation defaults to 14 days from request creation. Unsubscribe and deletion each default to 90 days from dispatch. Confirmation stores the deadline at request creation. A later settings change cannot extend an existing request through a reminder. The spool worker applies withdrawal settings at dispatch. Changing a setting does not alter a delivered link. Expiration is checked again on submission. Cleanup may remove a signing earlier. These settings are independent of maintenance thresholds.

Each confirmation request stores its deadline and random identifier in the existing fields. The queue contains authenticated placeholders. The spool worker needs the same installation signing secret as the widget application to issue links. The proof covers the operation, signing, stored identifier, random per-message nonce and expiry. Treat the key and queued content as sensitive. The default local stack uses the spool. Direct delivery outside that path does not expand placeholders.

GET and HEAD are previews. A POST requires a form proof bound to the link and a same-site browser cookie. The application locks the signing before checking current eligibility and committing changes with queued messages. Local Nginx suppresses request logs. The example FastCGI configuration bypasses caching and access logging for these routes. Verify all deployment proxies, error logs and tracing independently before exposure. Earlier unsigned URLs no longer work.

### Local measurements

One initial cold attempt failed during container startup before requests. The subsequent [matched workloads](matched-measurements.md) all passed with 19 submissions including the existing duplicate control, 18 previews and 18 protected confirmations per run. Each finished with 19 counted and verified records including setup. The p95 and p99 samples coincide in these small batches. Timings below cover the two POSTs separately. Preview GETs used two reads each with no writes. They are outside the timed confirmation POSTs. The table reports the rerun after fixing request deadlines and restoring the standard confirmation page layout. The earlier series also passed.

| Workload | Submit p50/p99 ms | Confirm p50/p99 ms | Submit reads/writes/ms SQL | Confirm reads/writes/ms SQL | CPU % | Used MiB | Disk in/out KiB |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Solo cold | 91/118 | 18/55 | 9.74/7.74/15.46 | 6.72/1.50/5.18 | 13.31 | 2614 | 0/25012 |
| Solo warm | 98/127 | 19/63 | 9.84/7.74/15.70 | 6.72/1.50/5.57 | 13.42 | 2603 | 0/25856 |
| Mixed cold | 132/161 | 21/62 | 9.74/7.74/16.96 | 6.72/1.50/7.24 | 22.55 | 2679 | 0/50648 |
| Mixed warm | 125/160 | 30/67 | 9.84/7.74/18.83 | 5.94/1.50/6.21 | 23.29 | 2682 | 0/53912 |

Every confirmation committed one transaction. No measured rollback, cache tag version advance or HTTP error occurred. Peak PHP usage was at most 3629 KiB on submission and 2364 KiB on confirmation. Mixed cold and warm runs had 18 and 14 confirmation POSTs overlapping both search and export respectively. Search averaged 35 reads and exports seven reads and one write per request. Earlier measurements timed a mutating GET, so confirmation latencies cover different work.

#### Serialized submissions

The same workloads at a9a411f counted 19 verified signings per run. Both mixed runs overlapped all 19 measured submissions and all 18 confirmation POSTs with search and export. There were no HTTP errors, rollbacks or cache tag version advances. Peak PHP usage was 3679 KiB on submission and 2364 KiB on confirmation. Each POST committed one transaction. Submission gained about two reads and mixed p99 rose by 29–36 ms in these small samples. The test does not isolate a causal latency cost.

| Workload | Submit p50/p99 ms | Confirm p50/p99 ms | Submit reads/writes/ms SQL | Confirm reads/writes/ms SQL | CPU % | Used MiB | Disk in/out KiB |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Solo cold | 106/131 | 23/63 | 11.89/7.74/16.45 | 6.67/1.5/6.47 | 13.61 | 2671 | 0/27740 |
| Solo warm | 99/119 | 19/53 | 11.89/7.74/14.97 | 6.67/1.5/5.13 | 13.77 | 2608 | 0/21704 |
| Mixed cold | 160/197 | 22/76 | 11.84/7.74/24.76 | 6.72/1.5/6.31 | 22.98 | 2683 | 0/51596 |
| Mixed warm | 139/189 | 24/67 | 11.84/7.74/20.63 | 6.67/1.5/7.62 | 23.02 | 2700 | 0/54816 |

## Historical signing path

1. `apps/widget/modules/widget/actions/actions.class.php` handles sign and signHp. It checks the public [widget hash](architecture.md), loads action and language, checks dates and billing on submission, then binds `PetitionSigningForm`. The [submission transaction](concurrency.md) checks petition and email after acquiring the address lock. It allows a pending retry, a counted non-subscriber opting in, and special handling for targeted actions.
2. `lib/form/doctrine/PetitionSigningForm.class.php` sets fields, email hash and codes. It may delete an older pending row, request [separate consent](retries.md) for a counted non-subscriber, or keep the existing row. Email-to-list and pledge paths can reuse a signing, attach contacts and store per-wave data. Test no-target and simultaneous submissions.
3. The form calls `UtilEmailValidation::send` for email validation. The form indexes normalized contact terms within the same transaction. The controller updates petition and widget activity via parameterized SQL to avoid petition cache invalidation. `PetitionSigningSearchTable` saves up to 11 distinct terms of 3–48 characters after truncation, one save per term inside a nested transaction. It rolls back and catches errors. Test search consistency independently of signing success.
4. `executeValidate` checks the signing code or a matching wave. Pending signings, pending waves and counted but unverified signings can qualify. Effects include target mail or wave scheduling, quota use, counted and verified flags, email hash, optional subscriber export, thank-you mail and landing page. Trace OpenECI referral handling separately if retained. Several effects precede the final save. Verify concurrent requests and failures.
5. `executeUnsubscribe` clears the subscription. `executeDelete` removes the signing and may create a data-owner ticket containing only the email address. A later newsletter request rotates its unsubscribe binding separately from the deletion code. Trace dependent records, queued messages, tickets, saved downloads and backups when defining erasure.

| Validation setting | Status on save | Email path in the widget form |
| --- | --- | --- |
| Required | Pending by default | Confirmation requested |
| Only if subscribing | Counted | Skips validation without opt-in, requests it with opt-in |
| No requirement | Counted | Controller still passes email validation. Verify actual delivery before changing semantics. |

Counting, verification and subscription are independent. `PetitionSigningTable::andQuerySubscriber` filters by opt-in and widget ownership. `updateByDownload` selects counted rows. [Subscriber exports](export-characterization.md#subscriber-export-rule) must also require verification. The historical CSV path exposed unverified addresses. The current subscriber query enforces verified consent.

## Time and failure behavior

- Every 20 minutes cron runs deletion then recall, each limited to 1,000 records across pending signings and outstanding subscription requests. `queryPendingSignings` defaults to one reminder after three days since **update**, with `mailed_at` null. Recall records that timestamp. `queryPendingSigningsSinceCreation` selects pending rows older than fourteen days since **creation** and deletion increments a petition counter. Counted signings have [separate opt-in deadlines](maintenance-characterization.md#agreed-maintenance-rules). The jobs lock and recheck each candidate, then process outstanding choices within the remaining batch limit. These jobs do not establish token expiry.
- The factory examples now select the spool explicitly. The spool serializes Swift messages into `MailMessage` via `messagePlain`. `policat:send-emails` runs every minute with 100-message and five-second limits per flush and 11 repeats configured. Each poll selects due work by deadline and ID. The [spool](../lib/mailer/policatDoctrineSpool.class.php) conditionally claims the current attempt in MySQL immediately before transport.
- The [cron schedule](scheduled-tasks.md) runs deletion notices before the mail worker every minute and expires downloads every five minutes. It processes targeted waves, digests and open actions every ten minutes. Action scheduling, quota checks, newsletter export and rolling counts run hourly. Search and email hash maintenance tasks are outside the schedule.

## Mail retry decision

Keep the database queue and cron worker. After the initial attempt, retry temporary failures at most five times. Wait 1, 5, 15, 60 and 240 minutes respectively after each failed attempt. Remove the queued message on transport acceptance. Record permanent rejection or exhaustion of all five retries as a visible terminal failure.

Run `php symfony policat:send-emails --status` to see aggregate outcomes without dispatch. Ready and temporary rows have a due time. Polling before that time consumes no attempt. Permanent and exhausted rows have no deadline. The worker stores uncertain before calling send. This includes in-flight mail, partial acceptance and interrupted sends. Check whether a worker is still running and reconcile with the local transport before any manual recovery. A process exit before claiming leaves work available. After a claim the queue cannot prove non-acceptance from a missing response. Accepted rows are removed. A definite SMTP 4xx or connection refusal can be retried, a 5xx rejection ends delivery. See the [mail recovery scenario](../test/characterization/mail-recovery.cjs). Treat retained message contents as private.

[Cancellation on withdrawal](withdrawal.md#mail-cancellation-decision) uses the queue participation index and a final check before dispatch. Deletion cancels associated unsent messages and rebuilding a digest excludes the deleted participant. Unsubscribing cancels only outstanding newsletter requests. In-flight and uncertain messages require review.

The optional authenticated bounce webhook records a keyed digest of the normalized, permanently rejected address. The spool filters every recipient before sending, including after a retry delay. A verified signing survives even when deletion of unverified signings is enabled. Suppression is installation-wide. Rotating the installation signing secret also changes the lookup keys. The local gateway blocks incoming API traffic outside disposable webhook scenarios.

## Required safeguards before exposure

- Review the supporter link controls above. Test invalid, expired, repeated and parallel requests with exactly one set of side effects. See [OWASP token guidance](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html).
- Restrict shared caching to demonstrated public responses. Test across hosts, cookies, locales, widgets, identities and methods. Explicitly bypass caches for private routes, errors containing private data, confirmations, changes, administration and exports. Supporter link responses now request private, no-store. Require no-store for sensitive responses and redact URL codes from logs, traces and referrers.
- Guard stores Argon2id and upgrades a verified project SHA-512 crypt hash during login. Unknown algorithms fail closed. No plugin fallback is used. Each authenticated request rechecks active status, email, password and effective permissions against the login session. HTTP-only SameSite Lax cookies require HTTPS detection at the gateway for Secure. A reset is valid for 24 hours, bound to the current password and email, and consumed once under the account lock. The accounts scenario checks independent sessions, profile changes, logout, replays, role removal and local service logs. Test campaign, action, target list and widget-owner permissions directly on lists, API, prepare, download and deletion. Check both subscriber and ordinary data. Default to denial outside the authorized scope.
- Frontend enables CSRF through `frontendConfiguration` when configured. Widget settings disable global CSRF and escaping. Review each state change, template, HTML sanitizer, redirect, upload and parameterized query in context. Keep stress controllers isolated because signing returns a confirmation code in stress mode.
- Generate local secrets, restrict credentials, disable real egress, minimize records and define retention by store. Non-silent reminder output reports completion without addresses. Use synthetic data, log only safe metrics and verify deletion across derived stores. A security and privacy review remains a release prerequisite.

### Wave and subscriber measurements

All four workloads completed with zero HTTP errors, rollbacks or cache tag version advances. Each counted 19 verified signings including setup. The cold and warm mixed runs each overlapped 18 submissions and 18 confirmations with both competitors. Subscriber exports now expect one eligible address in the selected widget. Search still averaged 35 reads, export seven reads and one write. Peak PHP usage reached 3681 KiB on submission and 2365 KiB on approval. The p95 and p99 pairs coincided. The new subscription deadline index was present, with cron jobs idle. Another isolated database ran during part of the solo cold check, so the machine-wide memory figures are not directly comparable.

| Workload | Submit p50/p99 ms | Confirm p50/p99 ms | Submit reads/writes/ms SQL | Confirm reads/writes/ms SQL | CPU % | Used MiB | Disk in/out KiB |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Solo cold | 82/114 | 19/50 | 12.11/7.74/12.12 | 6.72/1.5/5.61 | 12.86 | 3171 | 0/18212 |
| Solo warm | 93/120 | 18/53 | 12.05/7.74/13.43 | 6.72/1.5/5.16 | 14.8 | 2618 | 16/25616 |
| Mixed cold | 148/168 | 21/65 | 12/7.74/21.34 | 6.72/1.5/6.04 | 22.95 | 2649 | 0/49432 |
| Mixed warm | 149/175 | 23/75 | 12/7.74/20.13 | 6.61/1.5/6.26 | 24.4 | 2709 | 0/50332 |

### Local form protection measurements

With the optional challenge off, all four workloads passed without HTTP errors, rollbacks or cache tag version advances. Mixed cold and warm overlapped 19 submissions with both competitors and 16 and 15 confirmations respectively. PHP peaked at 3734 KiB for submission and 2374 KiB for approval. The immediate settings check costs one more read per submission. Two local file updates count attempts. The separate browser challenge fetch is outside the sampler. Warm mixed submission p99 rose from 175 to 321 ms and solo cold from 114 to 228 ms. SQL time and confirmation latency also increased, so these runs cannot isolate the cost of file locking. Repeat under controlled host load before sizing capacity.

| Workload | Submit p50/p99 ms | Confirm p50/p99 ms | Submit reads/writes/ms SQL | Confirm reads/writes/ms SQL | CPU % | Used MiB | Disk in/out KiB |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Solo cold | 182/228 | 40/142 | 13.11/7.74/34.29 | 6.67/1.5/17.06 | 15.15 | 2615 | 8/26000 |
| Solo warm | 162/190 | 26/74 | 13.05/7.74/27.4 | 6.72/1.5/7.26 | 14.87 | 2600 | 0/25216 |
| Mixed cold | 150/194 | 32/74 | 13.11/7.74/20.92 | 6.61/1.5/9.52 | 23.44 | 2689 | 0/54404 |
| Mixed warm | 231/321 | 37/93 | 13/7.74/43.87 | 6.61/1.5/8.18 | 25.28 | 2623 | 0/53992 |

### Queue recovery measurements

With the due index and atomic mail claims, all four workloads passed without HTTP errors, rollbacks or cache tag version advances. Mixed cold and warm runs overlapped 19 and 16 submissions with both competitors respectively, plus 18 confirmations each. PHP peaked at 3695 KiB on submission and 2376 KiB on confirmation. Successful dispatch now uses a conditional update and a delete in the worker, outside HTTP SQL measurements. Disk output increased in all four runs. Warm mixed submission p99 returned to 170 ms. Host load varied between series.

| Workload | Submit p50/p99 ms | Confirm p50/p99 ms | Submit reads/writes/ms SQL | Confirm reads/writes/ms SQL | CPU % | Used MiB | Disk in/out KiB |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Solo cold | 118/139 | 22/66 | 13.05/7.74/15.71 | 6.61/1.5/6.15 | 14.19 | 2685 | 0/35580 |
| Solo warm | 99/142 | 19/66 | 13.05/7.74/15.11 | 6.67/1.5/5.59 | 13.36 | 2584 | 0/32512 |
| Mixed cold | 153/213 | 23/68 | 13/7.74/22.26 | 6.72/1.5/6.81 | 22.93 | 2694 | 0/61536 |
| Mixed warm | 132/170 | 24/75 | 13.11/7.74/18.02 | 6.72/1.5/7.88 | 22.94 | 2691 | 0/61716 |

### Mail cancellation and deletion notice measurements

One cold page request returned HTTP 500, leaving 17 pending signings. A later warm confirmation returned HTTP 500, leaving one pending signing. No cause was established. A diagnostic harness edit briefly prevented startup due to invalid PowerShell syntax. After correction a complete series passed with zero HTTP errors, measured rollbacks or cache tag version advances. Both mixed runs overlapped 16 submissions and 18 confirmations with search and export. PHP peaks were 3696 and 2378 KiB. Doctrine metrics exclude direct PDO statements. Each queued participation message also checks its signing IDs and inserts one link per participation. Mail suppression and deletion notice maintenance run outside the timed HTTP flows.

| Workload | Submit p50/p99 ms | Confirm p50/p99 ms | Submit reads/writes/ms SQL | Confirm reads/writes/ms SQL | CPU % | Used MiB | Disk in/out KiB |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Solo cold | 114/139 | 26/64 | 13.05/7.74/18.33 | 6.61/1.5/6.9 | 13.77 | 2604 | 0/32252 |
| Solo warm | 107/127 | 19/53 | 13/7.74/15.52 | 6.72/1.5/5.25 | 13.66 | 2617 | 0/33660 |
| Mixed cold | 131/191 | 23/70 | 13.05/7.74/19.88 | 6.67/1.5/5.94 | 22.95 | 2724 | 0/58944 |
| Mixed warm | 157/170 | 24/74 | 13.11/7.74/22.91 | 6.72/1.5/8.82 | 23.44 | 2711 | 0/59536 |

### Export expiry measurements

The first mixed warm run failed one confirmation with HTTP 500 and left one pending signing. The redacted trace located a file cache read failure at sfFileCache line 219. The default tagging cache now treats a vanished file as expired and still reports an unreadable file. After the change all four workloads passed without HTTP errors, measured rollbacks or cache tag version advances. Mixed cold and warm runs overlapped 17/18 submissions and 15/18 confirmations with both competitors. Peak PHP allocations were 3696/2378 KiB. Warm mixed submission p99 rose from 170 to 186 ms. Direct PDO work such as registering an export file and recording its exact signing IDs is outside Doctrine SQL metrics. These runs include session access rechecks for dashboard traffic.

| Workload | Submit p50/p99 ms | Confirm p50/p99 ms | Submit reads/writes/ms SQL | Confirm reads/writes/ms SQL | CPU % | Used MiB | Disk in/out KiB |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Solo cold | 114/139 | 23/72 | 13/7.74/16.83 | 6.56/1.5/6.42 | 15.22 | 2608 | 0/36768 |
| Solo warm | 97/131 | 18/51 | 13.11/7.74/15.21 | 6.67/1.5/5.2 | 12.95 | 2623 | 0/28632 |
| Mixed cold | 118/155 | 27/67 | 13/7.74/18.11 | 6.67/1.5/5.84 | 22.19 | 2701 | 0/60024 |
| Mixed warm | 145/186 | 23/63 | 13/7.74/17.59 | 6.61/1.5/6.86 | 23.23 | 2652 | 0/55960 |

## Dashboard and public delivery

The `dashboard` scenario exercises a campaign administrator changing the campaign name and target list, an action member editing an English translation with Unicode text and a widget owner editing a widget. The test compares persistent records, roles, tickets, messages and downloads around denied requests. Symfony forms validate session CSRF credentials. Standalone buttons use a session and operation HMAC with strict comparison. Request IDs in these four paths go through Doctrine primary key lookups or bound filters. API signer ordering uses an allowlisted switch. This is coverage of representative writes. It does not establish safety of every query or bulk import.

| Surface | Other changes to review when extending permissions |
| --- | --- |
| Campaign | Membership, invitations, switches, privacy translations, address, data officer changes, deletion and recovery |
| Action | Join and leave, membership, targeting, translations, follow-up, file changes, counter and partner settings, deletion |
| Target list | Contacts, fields, grants, imports, copying, truncation, activation and removal |
| Widget | Create, copy, account connection and data ownership requests or revocation |
| Shared administration | Profiles, roles, tickets, billing, quotas, exports, mail service settings, languages and global settings |

Media uploads accept decoded web images up to 16 million pixels within existing byte limits. The MIME declaration must match the detected image type and GD must decode it. The media scenario compares the stored file count and returned PNG bytes. Keep image storage non-executable and restrict write access to the application. Public media are intentionally readable. The local test reads the authenticated media route. Public CDN behavior and removal of cached copies require separate checks.

API v2 status 1 grants counter updates only. Statuses 3, 4 and 5 add signer lists, email hashes or both. Status 2 blocks access while retaining offsets. Status 0 also excludes offsets. Use the action's Counter & API settings and a separate credential per partner. Never place tokens in query strings. The isolated `partners` gateway only opens the action API inside its disposable network. The local default still blocks it. Partner list and hash grants are independent. The public display route is intentionally readable by anyone when name display is enabled. Published names can be collected automatically. Disabling name display also closes the list API. Hashes remain sensitive even without names.

Both production entry points default to private, no-store and suppress referrers. Only successful anonymous GET or HEAD requests to the numeric widget script without query, cookies, authorization or response cookies may be shared for ten seconds. The example FastCGI key includes scheme, host and request URI. The Symfony view cache has its own lifetimes. The `isolation` gateway imports the example FastCGI location and maps into the portless local test. Normal local scenarios do not run that FastCGI cache. Check reverse proxies, TLS, log collection and error pages independently before deployment.

### Response isolation measurements

All four signing workloads passed without HTTP errors, measured rollbacks or cache tag version advances. Both competitors overlapped 18 submissions and 18 confirmations cold, and 17 submissions and 14 confirmations warm. Peak PHP allocations reached 3697 and 2379 KiB. Compared with the preceding series, mixed submission p99 rose by 40 ms cold and fell by 23 ms warm. These small batches do not isolate causality. Doctrine excludes direct PDO and separate worker work. The measurements use the standard local gateway. The isolation scenario separately required real FastCGI misses, hits and bypasses across two hosts and English and German widget scripts.

| Workload | Submit p50/p99 ms | Confirm p50/p99 ms | Submit reads/writes/ms SQL | Confirm reads/writes/ms SQL | CPU % | Used MiB | Disk in/out KiB |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Solo cold | 125/174 | 30/66 | 13/7.74/20.21 | 6.72/1.5/8.18 | 14.67 | 2653 | 0/38164 |
| Solo warm | 97/124 | 20/53 | 13.11/7.74/13.89 | 6.72/1.5/5.23 | 13.42 | 2645 | 0/37844 |
| Mixed cold | 157/195 | 23/72 | 13/7.74/24.86 | 6.67/1.5/7.14 | 22.81 | 2691 | 0/61492 |
| Mixed warm | 133/163 | 26/64 | 13.11/7.74/18.77 | 6.72/1.5/5.93 | 23.08 | 2693 | 0/52616 |

## Retention and release checks

The following boundaries apply to the tested clean installation. Database administrators and filesystem or backup operators can bypass application permissions. Restrict those accounts and keep application secrets, dumps, logs and support exports outside source control.

| Store | Access, lifetime and cleanup | Residual exposure |
| --- | --- | --- |
| Signings, wave choices, contacts and search terms | Scope dashboard access by campaign, action and widget. Only verified current consent qualifies for subscriber access. Delete participation and derived search entries together. Remove pending requests after the separate fourteen-day threshold. Unsubscribe retains participation. | There is no general expiry for counted signings. A pending newsletter choice expiring on a counted signing leaves the participation intact. |
| Email hashes and partner credentials | Signing deletion removes the signing hash. Grant access per action and revoke the token when collaboration ends. Credentials are visible to action editors and stored in the database. | Treat hashes as personal data. Exported hashes and copied credentials are outside server deletion. Rotate credentials if exposed. |
| Delivery queue and suppressions | Restrict serialized mail to workers and trusted operators. Acceptance removes the queue row. Temporary failures have bounded retries. Review terminal and uncertain outcomes with the operator status command. Withdrawal cancels the corresponding unsent work and removes linked payloads from uncertain rows. | An in-flight envelope can still arrive. Other terminal payloads have no automatic purge. The installation-keyed address suppression digest remains to prevent repeat delivery. Protect the signing key and plan for its rotation. |
| Downloads and incremental history | Recheck access on preparation and retrieval. Revoke affected files on withdrawal. Refuse access at 24 hours from creation. Run `policat:expire-downloads` every five minutes and monitor storage failures. Preserve history independently. | A failed unlink can leave an inaccessible file on disk until cleanup succeeds. Local copies and third-party mailing lists require owner action. |
| Deletion tickets | The owner sees the address in the authenticated dashboard. Notices contain no supporter address. Closing deletes the task. Defaults remind on days 7 and 14, escalate on day 21 and clear the address on day 30. | An anonymized unresolved escalation remains visible. Notices alone do not prove external erasure. |
| Sessions, reset links, form limits and caches | Restrict server-side storage. Logout and access changes invalidate sessions. Reset digests expire after 24 hours. Form protection shards store keyed counters with ten-minute windows. Only explicitly published information belongs in shared widget output. | Expiry limits use. Physical cleanup depends on the session handler, requests to the shard, cache eviction and local maintenance. Clear caches after restoration. |
| Logs, traces, mailboxes and backups | The disposable gateway suppresses request logs. Scenario checks search local service diagnostics for synthetic markers. Generated test mail and databases stay inside isolated projects. | Gate release on verifying proxy and application log redaction, backup access and retention, restore-time reapplication of withdrawals, and deletion of external copies. Production SMTP, analytics, tracing and backup rotation were not exercised. |

Successful local checks do not authorize deployment. Keep release blocked if any sensitive response, URL, log, unbounded retained payload or restored copy is accessible outside its intended scope. Review terminal mail retention with operators before enabling live delivery.

## Integrated verification

The Epic 6 acceptance run covered 38 functional scenarios and four matched workload profiles. Each completed successfully, including reruns. Each scenario starts from a clean synthetic database and uses an internal Docker network. Browser checks use Chromium, the two PHP applications, MySQL and Mailpit. The SMTP fault fixture uses loopback. Payment and external integrations remained disabled. The browser network guard and service log checks cover the tested paths only.

Run each name with `./characterize.ps1 -Scenario <name>` in PowerShell 7. Use separate runs for the four measurements.

- Verification, deadlines and withdrawal included `signing`, `open-form`, `link-lifetimes`, `expiring-links`, `verification`, `fixed-delivery`, `retries`, `concurrency`, `maintenance`, `waves`, `withdrawal`.
- Mail and ownership included `mail-recovery`, `wave-cancellation`, `bounces`, `bounce-disabled` and `deletion-notices`. The real worker received an SMTP 451 response after deletion during the envelope exchange. The redacted row stayed unscheduled and no extra mail arrived after advancing retries.
- Access and delivery included `access`, `accounts`, `search`, `exports`, `increments`, `dashboard`, `media`, `partners`, `protection`, `isolation` and `jmeter`. The six regular accounts matched all 84 scope checks. Fifteen files denied other accounts subsequent processing and retrieval.
- Frontend regression covered `localization`, `navigation`, `privacy-labels`, `colors`, `retained`, `pledge-columns`, `pledge-response`, `site-content`, `sharing`, `support`, `support-dashboard`. The last signing run observed one verified signing and public count one 58.3 seconds after starting the mail confirmation flow.
- The [four profiles](#response-isolation-measurements) were `jmeter-cold`, `jmeter-warm`, `jmeter-mixed-cold` and `jmeter-mixed-warm`. The earlier failed runs remain recorded above. The version 4 baseline was installed twice and checked with a disposable forward migration and restore. The upgrade from version 3 also passed a no-op repeat and restore. See [local database checks](local-development.md).

Parallel test attempts failed during startup for mail recovery, isolation and localization and during initialization for expiring links. Docker reported less than 500 MiB available. After reclaiming old build cache all four ran successfully. One maintenance run stopped during form submission without a recorded HTTP status. Both subsequent runs passed with status checks and a redacted exception location hook enabled. The cause of the first failure is unknown. A separate mixed load failure identified a disappearing file-cache entry. Do not attribute historical [Epic 7 failures](../.scratch/database-performance/issues/01-diagnose-signing-http-500.md) to that observation without reproducing them.

Release still requires the deployment and storage checks above. No production service, backup, remote recipient or provider was tested.
