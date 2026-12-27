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

The first four mail outcomes and all initial count outcomes match the [spec hypotheses](../.scratch/characterization-tests/spec.md). The last two mail outcomes are observations. The scenario accepts either zero or one optional message, checks delivery against the queue and follows each offered link. The [editor](../apps/frontend/lib/form/EditPetitionForm.class.php) describes this setting as sending mail without requiring verification to count. The [signing form](../lib/form/doctrine/PetitionSigningForm.class.php) skips email validation only in the subscribers-only case without opt-in, introduced in `8331eca`.

## Reusing the checks

Use `create(admin, id, mode)` with string modes `'1'` (required), `'2'` (only subscribers) or `'0'` (optional). Pass a boolean fourth argument to `submit` for the subscription checkbox. Use `job('signing-state', { petition, widget, terms })` for a read-only snapshot of that widget and the **global** spool depth. Keep jobs sequential. The optional expected normalized terms stay local. The probe returns keyword counts and match counts. Never report row IDs.

[Signing helpers](../test/characterization/signing-helpers.cjs) check one participant in administration and read the matching Mailpit messages for the standard fixture. Use `confirmationLink(match)` only with a message from `confirmations(email)`. Keep messages and links in memory.
