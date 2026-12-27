# 09: Recover interrupted mail safely

**What to build:** Let operators distinguish safely recoverable mail from mail whose acceptance is uncertain.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [x] Use the existing database queue and bounded cron worker with an isolated transport. Overlap workers and verify only one active sender per message.
- [x] Interrupt before dispatch and recover known unsent work. Interrupt around transport acceptance and expose uncertain outcomes separately without automatic resend.
- [x] Remove accepted work after acceptance. Verify actual sink multiplicity, continued processing of unrelated mail and safe operator diagnostics without message content or recipients.
- [x] For schema changes verify fresh installation, forward migration and restore. For SQL, index, counter or cache changes compare cold and warm signing alone and with search and export, recording SQL work, invalidations, tail latency, errors and resource cost.

## Resolution

A process exit before SMTP startup left the message ready. Two workers delivered it to Mailpit once. Exit after acceptance kept an uncertain outcome. A later pass delivered unrelated work without repeating the accepted message. The CLI status check returned only aggregate categories. Two clean version 2 installs matched. Migration from version 1 retained queued work, a second pass was a no-op and restoration matched the original dump. See [measurements](../../../docs/security.md#queue-recovery-measurements).
