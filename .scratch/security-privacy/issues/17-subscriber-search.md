# 17: Restrict subscriber lists and search

**What to build:** Let owners find confirmed subscribers and see outstanding confirmation totals separately.

**Blocked by:** 04: Confirm newsletter consent independently

**Status:** ready-for-agent

- [ ] Require a counted signing, verified address and confirmed current opt-in within the owner's scope. Preserve counted participant visibility and verification status.
- [ ] Check exact identities, pagination, filters and totals across campaigns and widgets in all modes. An outstanding later opt-in on a verified signing exposes no subscriber row.
- [ ] Confirm and withdraw choices. Verify the scoped outstanding tally and subscriber rows change without recounting participation. Replace historical expectations allowing unconfirmed results.
- [ ] For schema changes verify fresh installation, forward migration and restore. For SQL, index, counter or cache changes compare cold and warm signing alone and with search and export, recording SQL work, invalidations, tail latency, errors and resource cost.
