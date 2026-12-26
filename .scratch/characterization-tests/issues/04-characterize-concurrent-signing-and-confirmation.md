# 04: Characterize concurrent signing and confirmation

**What to build:** An organizer can determine whether overlapping requests lose participation or duplicate its effects.

**Blocked by:** [02: Characterize signing and verification modes](02-characterize-signing-and-verification-modes.md)

**Status:** ready-for-agent

- [x] Coordinate two ordinary submissions for one synthetic identity. In a separate case coordinate two confirmations using the same real message link.
- [x] Show that the requests overlap. Capture both outcomes without logging payloads or links and compare with sequential controls.
- [x] Reconcile final signing identities, search visibility, counters, verification, subscriptions, quota consumption and queued and delivered messages after processing settles.
- [x] Document repeat count and observed variability. Report duplicate or lost effects with a minimal reproducer even when both responses indicate success.

## Resolution

Implemented in b0ca479. The Docker run of ./characterize.ps1 -Scenario concurrency passed against 7bbd2d8. See the [reproducer and observations](../../../docs/concurrency.md) for all eight pairs. Monotonic PHP intervals overlapped on every simultaneous pair and neither control. Both responses indicated success each time.

All three simultaneous submission pairs left two pending opt-ins for one address, compared with one pending opt-in sequentially. Both paths delivered two messages. This is a suspected duplicate, not a required outcome. All confirmation pairs retained one verified participant without further delivery. Search, public counts, stored terms, queue and quota checks reconciled. The effect of following both distinct links remains unknown.
