# Retrying a signing

Run `./characterize.ps1 -Scenario retries` with the [local prerequisites](characterization.md). One supporter uses the same English widget throughout. Verification is required. The organizer checks the data view after every transition. Messages come from the real worker and Mailpit. The scenario identifies each new message by set difference, independent of delivery order.

## Observations

| Supporter action | Surviving row | Counted | Verified | Subscribed | Delivered so far after worker |
| --- | --- | --- | --- | --- | --- |
| Submit two malformed addresses | None | 0 | – | – | 0 |
| Sign without subscribing | A | 0 | No | No | 1 |
| Retry with corrected surname | B | 0 | No | No | 2 |
| Open A | B | 0 | No | No | 2 |
| Open B, replay B then A | B | 1 | Yes | No | 2 |
| Sign again without subscribing | B | 1 | Yes | No | 2 |
| Sign again with opt-in | B | 1 | Yes | Pending | 3 |
| Resend, approve both links concurrently and replay | B | 1 | Yes | Yes | 4 |

The form rejects malformed inputs. An unchanged counted repeat returns normal success without sending mail. Each new request queues one confirmation. No click adds mail or uses quota with billing disabled. The public counter reaches one and stays there throughout the new choice. Administration hides pending rows and reports the pending total separately.

Both rejected and successful links return HTTP 200. A replaced row's link shows a missing-data message. Only the first explicit approval renders the widget. The [validation action](../apps/widget/modules/widget/actions/actions.class.php) accepts pending participation, an unverified counted signing or a separately requested later choice. A verified signing can approve only the outstanding choice. Replays of the current link leave the observed state unchanged.

## Later opt-in decision

Commit `2e3e885` (#142) permitted later subscription by replacing the signing. This temporarily removed the participant. The [form](../lib/form/doctrine/PetitionSigningForm.class.php) now requests a separate confirmation on the existing counted signing. A later choice has subscribe=2 until confirmed. The new request replaces the validation binding, stores its request time and rotates the unsubscribe identifier independently of deletion. Resending retains those values. Approval changes the choice and verifies the address without repeating target delivery, charging quota or sending another thank-you. Withdrawal clears the outstanding choice and invalidates its approval links.

The maintainer confirmed that an already verified signing must remain counted even if the supporter never confirms the later opt-in. Only the new subscription needs confirmation. Keep the address out of [subscriber exports](export-characterization.md#subscriber-export-rule) until then. Check that the public and administrative counts stay at one through submission, confirmation and replay. In a separate run without confirmation, verify that [pending cleanup](maintenance-characterization.md) preserves the original signing.

Apply the [maintenance deadlines](maintenance-characterization.md#agreed-maintenance-rules) to the later opt-in. Check for one reminder after three days and removal of only the outstanding opt-in after fourteen days. Confirm that the address stays out of subscriber exports after cleanup.

## Search fixture

After the standard `submit`, use [`retry(guest, frame, email, subscribe = false)`](../test/characterization/retry-fixture.cjs) on a fresh public form with the same email. It changes the surname and returns the submission JSON. Keep this response local. All three normalized terms match the current identity at every step. The previous surname disappears and there are no orphan terms. These checks cover stored terms and ordinary list visibility. Ticket 10 exercises filtered search and pagination.
