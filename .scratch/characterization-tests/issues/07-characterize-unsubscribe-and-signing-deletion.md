# 07: Characterize unsubscribe and signing deletion

**What to build:** A supporter can understand how withdrawing a subscription differs from deleting participation.

**Blocked by:** [02: Characterize signing and verification modes](02-characterize-signing-and-verification-modes.md)

**Status:** ready-for-agent

- [x] Exercise unsubscribe and deletion separately through ordinary application flows with comparable synthetic records and an unaffected control.
- [x] Compare participation, verification, subscription, public counts, search visibility and subscriber eligibility before and after each operation.
- [x] Inspect related records, owner notifications or tickets, queued mail and existing download artifacts where applicable. Record residual data by category only.
- [x] Repeat each operation and report unexpected effects or privacy concerns separately from approved retention rules.

## Resolution

`./characterize.ps1 -Scenario withdrawal` passed against the application at `7bbd2d8`. See [the reproduction and privacy findings](../../../docs/withdrawal.md). All three verified opt-ins remained counted after unsubscribe. Deletion removed one signing and three search terms. New subscriber files dropped from three rows to two and then one. The untouched control remained eligible. Replays produced no further observed changes.

The original file remained retrievable. One deletion ticket retained identity, and a queued thank-you reached Mailpit after deletion. Mailpit captured no owner notification despite the additional queue entry. See the subsequent decisions on [export retention](../../../docs/withdrawal.md#export-retention-decision) and [deletion ticket contents and notification](../../../docs/withdrawal.md#deletion-ticket-follow-up).
