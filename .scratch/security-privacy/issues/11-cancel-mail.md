# 11: Cancel unsent mail on withdrawal

**What to build:** Let a supporter stop pending deliveries according to the choice they withdraw.

**Blocked by:** 10: Retry temporary mail failures

**Status:** ready-for-agent

- [x] Delete before scheduling, after queueing and during retry delay. Stop confirmations, reminders, thank-you mail and target deliveries including confirmed scheduled waves. Preserve the owner notice.
- [x] Unsubscribe cancels only outstanding newsletter work. Preserve the signing and unrelated deliveries.
- [x] Repeat each operation, run scheduling and mail workers past retry deadlines and check exact sink recipients against an unaffected control. Recheck cancellation before dispatch.
- [x] For schema changes verify fresh installation, forward migration and restore. For SQL, index, counter or cache changes compare cold and warm signing alone and with search and export, recording SQL work, invalidations, tail latency, errors and resource cost.

## Resolution

Withdrawal and wave cancellation exercised deletion while pending, scheduled, queued and waiting for retry. The unaffected control reached the target exactly once. A delayed thank-you and newsletter retry were cancelled separately. The owner received one notice. The ordinary list and pledge wave scenarios passed. Two clean installations and the version 3 migration, no-op and restore passed. Restoration required removing newly added tables before loading the older dump. See [measurements and failed attempts](../../../docs/security.md#mail-cancellation-and-deletion-notice-measurements).
