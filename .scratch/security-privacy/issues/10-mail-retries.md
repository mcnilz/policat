# 10: Retry temporary mail failures

**What to build:** Let short outages recover automatically and make permanent delivery failures visible.

**Blocked by:** 09: Recover interrupted mail safely

**Status:** ready-for-agent

- [ ] After the initial attempt wait 1, 5, 15, 60 and 240 minutes after successive temporary failures. Polling before each deadline consumes no attempt.
- [ ] Simulate refusal then recovery, permanent rejection and exhaustion. Check due times, one accepted delivery on recovery and visible terminal failure immediately on permanent rejection or after five unsuccessful retries.
- [ ] Repeat with overlapping workers. Terminal and uncertain work is never blindly retried. Expose safe counts and failure categories.
- [ ] For schema changes verify fresh installation, forward migration and restore. For SQL, index, counter or cache changes compare cold and warm signing alone and with search and export, recording SQL work, invalidations, tail latency, errors and resource cost.
