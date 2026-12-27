# 19: Revoke and expire export files

**What to build:** Let supporters withdraw data from existing server downloads while owners keep accurate incremental history.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Unsubscribe and deletion immediately invalidate affected files even through old links. Repeat each operation and preserve unaffected files and authorized fresh exports.
- [ ] Test before, at and after 24 hours from creation. Deny access at expiry and verify repeated cleanup removes expired files from server storage.
- [ ] Verify revocation and cleanup leave incremental history intact. Compare subsequent authorized increments against exact eligible identities.
- [ ] For schema changes verify fresh installation, forward migration and restore. For SQL, index, counter or cache changes compare cold and warm signing alone and with search and export, recording SQL work, invalidations, tail latency, errors and resource cost.
