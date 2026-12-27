# 12: Honor hard bounce policy

**What to build:** Let operators suppress undeliverable mail and choose whether to remove unverified signings.

**Blocked by:** 10: Retry temporary mail failures

**Status:** ready-for-agent

- [x] Keep webhooks optional and authenticated. Exercise synthetic events in isolation. Disabled or unauthorized events change nothing.
- [x] Suppress further delivery including scheduled retries after a permanent bounce. With deletion disabled record the bounce and retain the signing and count.
- [x] With deletion enabled remove pending and counted unverified signings. Decrement only counted rows once across replay. Retain verified signings including those awaiting a new opt-in. Check public totals and mail.
- [x] For schema changes verify fresh installation, forward migration and restore. For SQL, index, counter or cache changes compare cold and warm signing alone and with search and export, recording SQL work, invalidations, tail latency, errors and resource cost.

## Resolution

Disabled and unauthorized HTTP cases changed nothing. Authenticated events covered both deletion settings, pending and counted unverified signings, a verified signing with a later opt-in and a fixed action target. Replays did not double count. Public totals and exact delayed Mailpit recipients matched. See [migration evidence](11-cancel-mail.md#resolution) and [measurements](../../../docs/security.md#mail-cancellation-and-deletion-notice-measurements).
