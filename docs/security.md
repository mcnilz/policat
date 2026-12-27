# Signing, privacy and delivery

Static observations at `5c64998`. These describe code paths and review priorities. Runtime controls and effective configuration still need tests. Treat participation, email hashes, search keywords, exports and queued messages as sensitive because they can identify people and reveal political preferences.

## What happens to a signing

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

- Every 20 minutes cron runs deletion then recall, each limited to 1,000 pending signings. `queryPendingSignings` defaults to one reminder after three days since **update**, with `mailed_at` null. Recall records that timestamp. `queryPendingSigningsSinceCreation` selects pending rows older than fourteen days since **creation** and deletion increments a petition counter. Counted but unverified rows fall outside both filters. Apply the [separate opt-in deadlines](maintenance-characterization.md#agreed-maintenance-rules) for counted signings in Epic 5. These jobs do not establish token expiry.
- Both factory examples declare `delivery_strategy` twice. Verify the parsed strategy. The spool serializes Swift messages into `MailMessage` via `messagePlain`. `policat:send-emails` runs every minute with a timestamp file lock, 100-message and five-second limits per flush and 11 repeats configured. These repeats poll the queue. The [spool](../lib/mailer/policatDoctrineSpool.class.php#L107) deletes before sending and catches delivery exceptions without requeueing. The historical reason for deleting first is unknown.
- `crontab` also schedules geo processing, digest and open actions every ten minutes, OpenECI every five, and scheduling, quotas, mail export and 24-hour totals hourly. Search and email hash maintenance tasks exist outside that schedule.

## Mail retry decision

Keep the database queue and cron worker. After the initial attempt, retry temporary failures at most five times. Wait 1, 5, 15, 60 and 240 minutes respectively after each failed attempt. Remove the queued message on transport acceptance. Record permanent rejection or exhaustion of all five retries as a visible terminal failure.

Recover interrupted work without letting concurrent workers send the same message. If transport acceptance is uncertain, flag the outcome separately and avoid blind resends. Apply [mail cancellation rules](withdrawal.md#mail-cancellation-decision) before retries. Test refusal, recovery, cancellation, overlap and uncertain acceptance with an isolated local transport.

## Required safeguards before exposure

- `PetitionSigning::genCode` uses [mt_rand](https://www.php.net/manual/en/function.mt-rand.php). Replace it with supported secure randomness, purpose-specific signing or wave binding, protected token storage, explicit expiry and atomic consumption. Update schema, route patterns, templates and Nginx together. Make link previews harmless and require deliberate confirmation. Test invalid, expired, repeated and parallel requests with exactly one set of side effects. See [OWASP token guidance](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html).
- Restrict shared caching to demonstrated public responses. Test across hosts, cookies, locales, widgets, identities and methods. Explicitly bypass caches for private routes, errors containing private data, confirmations, changes, administration and exports. Validation currently sets private with a 60 s lifetime on success. Require no-store for sensitive responses and redact URL codes from logs, traces and referrers.
- Review Guard, `myUser`, session renewal, password reset and the project's `sfGuardUser` crypt and fallback checks. Test campaign, action, target list and widget-owner permissions directly on lists, API, prepare, download and deletion. Check both subscriber and ordinary data. Default to denial outside the authorized scope.
- Frontend enables CSRF through `frontendConfiguration` when configured. Widget settings disable global CSRF and escaping. Review each state change, template, HTML sanitizer, redirect, upload and parameterized query in context. Keep stress controllers isolated because signing returns a confirmation code in stress mode.
- Generate local secrets, restrict credentials, disable real egress, minimize records and define retention by store. Non-silent reminder output includes email. Use synthetic data, log only safe metrics and verify deletion across derived stores. A security and privacy review remains a release prerequisite.
