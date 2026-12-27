# Signing, privacy and delivery

Static observations at `5c64998`. These describe code paths and review priorities. Runtime controls and effective configuration still need tests. Treat participation, email hashes, search keywords, exports and queued messages as sensitive because they can identify people and reveal political preferences.

## Supporter links in Epic 6

Administrators set global lifetimes in **Supporter link lifetimes** under Settings. Enter whole days from 1 to 36500. Confirmation defaults to 14 days from request creation. Unsubscribe and deletion each default to 90 days from dispatch. Confirmation stores the deadline at request creation. A later settings change cannot extend an existing request through a reminder. The spool worker applies withdrawal settings at dispatch. Changing a setting does not alter a delivered link. Expiration is checked again on submission. Cleanup may remove a signing earlier. These settings are independent of maintenance thresholds.

Each confirmation request stores its deadline and random identifier in the existing fields. The queue contains authenticated placeholders. The spool worker needs the same installation signing secret as the widget application to issue links. The proof covers the operation, signing, stored identifier, random per-message nonce and expiry. Treat the key and queued content as sensitive. The default local stack uses the spool. Direct delivery outside that path does not expand placeholders.

GET and HEAD are previews. A POST requires a form proof bound to the link and a same-site browser cookie. The application locks the signing before checking current eligibility and committing changes with queued messages. Local Nginx suppresses request logs. The example FastCGI configuration bypasses caching and access logging for these routes. Verify all deployment proxies, error logs and tracing independently before exposure. Earlier unsigned URLs no longer work.

### Local measurements

One initial cold attempt failed during container startup before requests. The subsequent [matched workloads](matched-measurements.md) all passed with 19 submissions including the existing duplicate control, 18 previews and 18 protected confirmations per run. Each finished with 19 counted and verified records including setup. The p95 and p99 samples coincide in these small batches. Timings below cover the two POSTs separately. Preview GETs used two reads each with no writes. They are outside the timed confirmation POSTs. The earliest runs preceded restoration of the standard confirmation page layout, so these are development measurements, not release thresholds.

| Workload | Submit p50/p99 ms | Confirm p50/p99 ms | Submit reads/writes/ms SQL | Confirm reads/writes/ms SQL | CPU % | Used MiB | Disk in/out KiB |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Solo cold | 88/126 | 18/48 | 8.89/7.74/12.56 | 5.17/1.50/5.47 | 13.35 | 2607 | 0/25296 |
| Solo warm | 89/115 | 16/45 | 8.89/7.74/14.90 | 5.17/1.50/4.95 | 12.88 | 2602 | 0/23952 |
| Mixed cold | 130/158 | 27/73 | 8.79/7.74/18.78 | 6.67/1.50/8.22 | 23.08 | 2714 | 4/53656 |
| Mixed warm | 130/166 | 27/66 | 8.79/7.74/25.87 | 6.28/1.50/5.91 | 25.14 | 2680 | 0/50892 |

Every confirmation committed one transaction. No measured rollback, cache tag version advance or HTTP error occurred. Peak PHP usage was at most 3626 KiB on submission and 2364 KiB on confirmation. Mixed cold and warm runs had 18 and 12 confirmation POSTs overlapping both search and export respectively. Search averaged 35 reads and exports seven reads and one write per request. Earlier measurements timed a mutating GET, so confirmation latencies cover different work.

## Historical signing path

1. `apps/widget/modules/widget/actions/actions.class.php` handles sign and signHp. It checks the public [widget hash](architecture.md), loads action and language, checks dates and billing on submission, then binds `PetitionSigningForm`. `ValidatorUniqueEmail` looks up petition and email. It allows a pending retry, a counted non-subscriber opting in, and special handling for targeted actions.
2. `lib/form/doctrine/PetitionSigningForm.class.php` sets fields, email hash and codes. It may delete an older pending row, replace a counted non-subscriber on opt-in, or keep the existing row. Email-to-list and pledge paths can reuse a signing, attach contacts and store per-wave data. Test no-target and simultaneous submissions.
3. The form calls `UtilEmailValidation::send` for email validation. The controller then indexes normalized contact terms and updates petition and widget activity via parameterized SQL to avoid petition cache invalidation. `PetitionSigningSearchTable` saves up to 11 distinct terms of 3–48 characters after truncation, one save each inside its own transaction. It rolls back and catches errors. Test search consistency independently of signing success.
4. `executeValidate` checks the signing code or a matching wave. Pending signings, pending waves and counted but unverified signings can qualify. Effects include target mail or wave scheduling, quota use, counted and verified flags, email hash, optional subscriber export, thank-you mail and landing page. Trace OpenECI referral handling separately if retained. Several effects precede the final save. Verify concurrent requests and failures.
5. `executeUnsubscribe` clears the subscription. `executeDelete` removes the signing and may create a data-owner ticket containing name and email. Both check the same deletion code. Trace dependent records, queued messages, tickets, saved downloads and backups when defining erasure.

| Validation setting | Status on save | Email path in the widget form |
| --- | --- | --- |
| Required | Pending by default | Confirmation requested |
| Only if subscribing | Counted | Skips validation without opt-in, requests it with opt-in |
| No requirement | Counted | Controller still passes email validation. Verify actual delivery before changing semantics. |

Counting, verification and subscription are independent. `PetitionSigningTable::andQuerySubscriber` filters by opt-in and widget ownership. `updateByDownload` selects counted rows. [Subscriber exports](export-characterization.md#subscriber-export-rule) must also require verification. The current CSV path exposes unverified addresses.

## Time and failure behavior

- Every 20 minutes cron runs deletion then recall, each limited to 1,000 pending signings. `queryPendingSignings` defaults to one reminder after three days since **update**, with `mailed_at` null. Recall records that timestamp. `queryPendingSigningsSinceCreation` selects pending rows older than fourteen days since **creation** and deletion increments a petition counter. Counted but unverified rows fall outside both filters. Apply the [separate opt-in deadlines](maintenance-characterization.md#agreed-maintenance-rules) for counted signings in Epic 6. These jobs do not establish token expiry.
- The factory examples now select the spool explicitly. The spool serializes Swift messages into `MailMessage` via `messagePlain`. `policat:send-emails` runs every minute with a timestamp file lock, 100-message and five-second limits per flush and 11 repeats configured. These repeats poll the queue. The [spool](../lib/mailer/policatDoctrineSpool.class.php#L107) deletes before sending and catches delivery exceptions without requeueing. The historical reason for deleting first is unknown.
- `crontab` also schedules geo processing, digest and open actions every ten minutes, OpenECI every five, and scheduling, quotas, mail export and 24-hour totals hourly. Search and email hash maintenance tasks exist outside that schedule.

## Mail retry decision

Keep the database queue and cron worker. After the initial attempt, retry temporary failures at most five times. Wait 1, 5, 15, 60 and 240 minutes respectively after each failed attempt. Remove the queued message on transport acceptance. Record permanent rejection or exhaustion of all five retries as a visible terminal failure.

Recover interrupted work without letting concurrent workers send the same message. If transport acceptance is uncertain, flag the outcome separately and avoid blind resends. Apply [mail cancellation rules](withdrawal.md#mail-cancellation-decision) before retries. Test refusal, recovery, cancellation, overlap and uncertain acceptance with an isolated local transport.

## Required safeguards before exposure

- Review the supporter link controls above. Test invalid, expired, repeated and parallel requests with exactly one set of side effects. See [OWASP token guidance](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html).
- Restrict shared caching to demonstrated public responses. Test across hosts, cookies, locales, widgets, identities and methods. Explicitly bypass caches for private routes, errors containing private data, confirmations, changes, administration and exports. Supporter link responses now request private, no-store. Require no-store for sensitive responses and redact URL codes from logs, traces and referrers.
- Review Guard, `myUser`, session renewal, password reset and the project's `sfGuardUser` crypt and fallback checks. Test campaign, action, target list and widget-owner permissions directly on lists, API, prepare, download and deletion. Check both subscriber and ordinary data. Default to denial outside the authorized scope.
- Frontend enables CSRF through `frontendConfiguration` when configured. Widget settings disable global CSRF and escaping. Review each state change, template, HTML sanitizer, redirect, upload and parameterized query in context. Keep stress controllers isolated because signing returns a confirmation code in stress mode.
- Generate local secrets, restrict credentials, disable real egress, minimize records and define retention by store. Non-silent reminder output includes email. Use synthetic data, log only safe metrics and verify deletion across derived stores. A security and privacy review remains a release prerequisite.
