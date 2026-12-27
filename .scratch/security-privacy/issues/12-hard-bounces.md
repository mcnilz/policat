# 12: Honor hard bounce policy

**What to build:** Let operators suppress undeliverable mail and choose whether to remove unverified signings.

**Blocked by:** 10: Retry temporary mail failures

**Status:** ready-for-agent

- [ ] Keep webhooks optional and authenticated. Exercise synthetic events in isolation. Disabled or unauthorized events change nothing.
- [ ] Suppress further delivery including scheduled retries after a permanent bounce. With deletion disabled record the bounce and retain the signing and count.
- [ ] With deletion enabled remove pending and counted unverified signings. Decrement only counted rows once across replay. Retain verified signings including those awaiting a new opt-in. Check public totals and mail.
- [ ] For schema changes verify fresh installation, forward migration and restore. For SQL, index, counter or cache changes compare cold and warm signing alone and with search and export, recording SQL work, invalidations, tail latency, errors and resource cost.
