# 11: Cancel unsent mail on withdrawal

**What to build:** Let a supporter stop pending deliveries according to the choice they withdraw.

**Blocked by:** 10: Retry temporary mail failures

**Status:** ready-for-agent

- [ ] Delete before scheduling, after queueing and during retry delay. Stop confirmations, reminders, thank-you mail and target deliveries including confirmed scheduled waves. Preserve the owner notice.
- [ ] Unsubscribe cancels only outstanding newsletter work. Preserve the signing and unrelated deliveries.
- [ ] Repeat each operation, run scheduling and mail workers past retry deadlines and check exact sink recipients against an unaffected control. Recheck cancellation before dispatch.
- [ ] For schema changes verify fresh installation, forward migration and restore. For SQL, index, counter or cache changes compare cold and warm signing alone and with search and export, recording SQL work, invalidations, tail latency, errors and resource cost.
