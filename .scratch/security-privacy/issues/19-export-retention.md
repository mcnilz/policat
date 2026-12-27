# 19: Revoke and expire export files

**What to build:** Let supporters withdraw data from existing server downloads while owners keep accurate incremental history.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [x] Unsubscribe and deletion immediately invalidate affected files even through old links. Repeat each operation and preserve unaffected files and authorized fresh exports.
- [x] Test before, at and after 24 hours from creation. Deny access at expiry and verify repeated cleanup removes expired files from server storage.
- [x] Verify revocation and cleanup leave incremental history intact. Compare subsequent authorized increments against exact eligible identities.
- [x] For schema changes verify fresh installation, forward migration and restore. For SQL, index, counter or cache changes compare cold and warm signing alone and with search and export, recording SQL work, invalidations, tail latency, errors and resource cost.

## Resolution

Verified with withdrawal and increments, including old and unaffected files, revoked full and incremental exports, a fresh eligible signing, retained history and repeated cleanup at the 24-hour boundary. Verified two fresh version 4 installations, migration from version 3, repeat migration and isolated restore. See [measurements](../../../docs/security.md#export-expiry-measurements).
