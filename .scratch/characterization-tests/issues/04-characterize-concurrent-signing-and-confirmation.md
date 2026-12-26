# 04: Characterize concurrent signing and confirmation

**What to build:** An organizer can determine whether overlapping requests lose participation or duplicate its effects.

**Blocked by:** [02: Characterize signing and verification modes](02-characterize-signing-and-verification-modes.md)

**Status:** ready-for-agent

- [ ] Coordinate two ordinary submissions for one synthetic identity. In a separate case coordinate two confirmations using the same real message link.
- [ ] Show that the requests overlap. Capture both outcomes without logging payloads or links and compare with sequential controls.
- [ ] Reconcile final signing identities, search visibility, counters, verification, subscriptions, quota consumption and queued and delivered messages after processing settles.
- [ ] Document repeat count and observed variability. Report duplicate or lost effects with a minimal reproducer even when both responses indicate success.
