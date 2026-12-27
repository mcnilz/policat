# 09: Recover interrupted mail safely

**What to build:** Let operators distinguish safely recoverable mail from mail whose acceptance is uncertain.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Use the existing database queue and bounded cron worker with an isolated transport. Overlap workers and verify only one active sender per message.
- [ ] Interrupt before dispatch and recover known unsent work. Interrupt around transport acceptance and expose uncertain outcomes separately without automatic resend.
- [ ] Remove accepted work after acceptance. Verify actual sink multiplicity, continued processing of unrelated mail and safe operator diagnostics without message content or recipients.
- [ ] For schema changes verify fresh installation, forward migration and restore. For SQL, index, counter or cache changes compare cold and warm signing alone and with search and export, recording SQL work, invalidations, tail latency, errors and resource cost.
