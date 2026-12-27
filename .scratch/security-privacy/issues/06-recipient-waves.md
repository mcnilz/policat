# 06: Confirm only new wave recipients

**What to build:** Let supporters add recipients without contacting anyone twice or counting another participation.

**Blocked by:** 02: Prevent duplicate participation and replay

**Status:** ready-for-agent

- [ ] For email-to-list and pledge actions, invalid selections create no work. All-repeat selections send no confirmation or target mail.
- [ ] A mixed selection produces one confirmation scoped to the new wave. Prior links cannot authorize it. Race and replay confirmation.
- [ ] Run scheduling and mail workers. Check exact new recipients, one counted signing, quota and no duplicate deliveries. Keep ordinary fixed-recipient actions working.
- [ ] For schema changes verify fresh installation, forward migration and restore. For SQL, index, counter or cache changes compare cold and warm signing alone and with search and export, recording SQL work, invalidations, tail latency, errors and resource cost.
