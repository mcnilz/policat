# 06: Confirm only new wave recipients

**What to build:** Let supporters add recipients without contacting anyone twice or counting another participation.

**Blocked by:** 02: Prevent duplicate participation and replay

**Status:** ready-for-agent

- [x] For email-to-list and pledge actions, invalid selections create no work. All-repeat selections send no confirmation or target mail.
- [x] A mixed selection produces one confirmation scoped to the new wave. Prior links cannot authorize it. Race and replay confirmation.
- [x] Run scheduling and mail workers. Check exact new recipients, one counted signing, quota and no duplicate deliveries. Keep ordinary fixed-recipient actions working.
- [x] For schema changes verify fresh installation, forward migration and restore. For SQL, index, counter or cache changes compare cold and warm signing alone and with search and export, recording SQL work, invalidations, tail latency, errors and resource cost.

## Resolution

Waves covered unmatched, malformed and partially invalid choices, all-repeat and mixed selections for both list and pledge actions. Each pair of racing approvals produced one scheduled wave. The local workers delivered once per new target. Quota stayed unchanged with billing off. Earlier links, reverse ordering and a standalone choice on a repeat did not authorize another request. Fixed-delivery kept ordinary targets working. [Matched measurements](../../../docs/security.md#wave-and-subscriber-measurements) cover the SQL changes.
