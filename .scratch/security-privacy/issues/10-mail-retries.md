# 10: Retry temporary mail failures

**What to build:** Let short outages recover automatically and make permanent delivery failures visible.

**Blocked by:** 09: Recover interrupted mail safely

**Status:** ready-for-agent

- [x] After the initial attempt wait 1, 5, 15, 60 and 240 minutes after successive temporary failures. Polling before each deadline consumes no attempt.
- [x] Simulate refusal then recovery, permanent rejection and exhaustion. Check due times, one accepted delivery on recovery and visible terminal failure immediately on permanent rejection or after five unsuccessful retries.
- [x] Repeat with overlapping workers. Terminal and uncertain work is never blindly retried. Expose safe counts and failure categories.
- [x] For schema changes verify fresh installation, forward migration and restore. For SQL, index, counter or cache changes compare cold and warm signing alone and with search and export, recording SQL work, invalidations, tail latency, errors and resource cost.

## Resolution

Mail recovery exercised the real CLI against a loopback SMTP peer. Two simultaneous workers issued one envelope per retry. Early polls left attempts unchanged. The five delays matched policy. RCPT rejection 550 was terminal, 451 exhausted after five retries, and recovery after connection refusal delivered once to Mailpit. See [database verification](09-mail-interruption.md#resolution) and [measurements](../../../docs/security.md#queue-recovery-measurements).
