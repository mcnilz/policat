# Signing and verification

Run `./characterize.ps1 -Scenario verification` under the [functional test prerequisites](characterization.md). This uses six independent English petitions and supporter sessions. Every public counter starts at zero. The organizer selects the setting before submission. The supporter accepts the privacy notice and sets the subscription checkbox explicitly.

## Counter feedback

Prompt public counter updates matter because they give participants feedback. Measure the time from count eligibility to the visible change. The 90-second test allowance below is not a product target. Where signing counts immediately, keep that feedback independent of [subscriber export verification](export-characterization.md#subscriber-export-rule).

## Observations

| Verification setting | Opt-in | After submission and worker | Queued → delivered | After following the link |
| --- | --- | --- | --- | --- |
| Required | No | Pending | 1 → 1 | Counted, verified |
| Required | Yes | Pending | 1 → 1 | Counted, verified |
| Only if subscribing | No | Counted | 0 → 0 | No link |
| Only if subscribing | Yes | Counted | 1 → 1 | Counted, verified |
| No requirement | No | Counted | 1 → 1 | Counted, verified |
| No requirement | Yes | Counted | 1 → 1 | Counted, verified |

All six signings start unverified. The subscription choice persists throughout. The organizer sees a pending count. The data view hides pending rows, so verification and opt-in are observable there only after counting. Read-only checks cover both flags throughout. Three normalized keywords match the synthetic name and email throughout. Each row keeps its identity. Quota use stays zero with local billing disabled. The public counter catches up within the 90-second allowance and confirmation never adds a second participant.

The scenario requires optional confirmation mail in both no-requirement cases. It checks that previews and unprotected submissions leave the signing unchanged, approves the request through the review form and checks replay. The [editor](../apps/frontend/lib/form/EditPetitionForm.class.php) describes this setting as sending mail without requiring verification to count. The [signing form](../lib/form/doctrine/PetitionSigningForm.class.php) skips email validation only in the subscribers-only case without opt-in, introduced in `8331eca`.

## Reusing the checks

Use `create(admin, id, mode)` with string modes `'1'` (required), `'2'` (only subscribers) or `'0'` (optional). Pass a boolean fourth argument to `submit` for the subscription checkbox. Use `job('signing-state', { petition, widget, terms })` for a read-only snapshot of that widget and the **global** spool depth. Keep jobs sequential. The optional expected normalized terms stay local. The probe returns keyword counts and match counts. Never report row IDs.

[Signing helpers](../test/characterization/signing-helpers.cjs) check one participant in administration and read the matching Mailpit messages for the standard fixture. Use `confirmationLink(match)` only with a message from `confirmations(email)`. Keep messages and links in memory.

## Deliberate confirmation checks

Run the following scenarios with the same isolated runner.

- `link-lifetimes` checks the three administration fields, defaults, overrides, validation and request binding.
- `open-form` uses an already open form after changing the closing date, required address fields and privacy wording. It requires the current fields and consent while accepting a wording-only change.
- `fixed-delivery` opens one link in two browsers. A form proof from the other browser must fail. Concurrent approvals and a replay produce one verified participation and one message in the fixed recipient's mailbox. Billing is disabled, so the quota must stay unchanged.
- `expiring-links` ages a synthetic request and simulates earlier dispatch for the two withdrawal purposes. It checks all three approvals after their deadlines without running maintenance. The runner scans local service logs for the complete credential pattern without printing matching records.
- `withdrawal` temporarily prevents verification with a constraint in the disposable database. A failed transition must roll back the queued thank-you message and leave the signing eligible for a subsequent successful submission.
