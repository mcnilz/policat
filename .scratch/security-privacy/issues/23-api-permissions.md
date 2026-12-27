# 23: Separate API v2 permissions

**What to build:** Let partners combine action counts without automatically granting access to participants or email hashes.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Use isolated local API fixtures with external access still disabled. Verify authorized aggregate counts including partner offsets.
- [ ] Check participant lists and email hashes independently with permitted, missing, revoked and wrong-action credentials. Aggregate access alone grants neither.
- [ ] Verify denial returns no sensitive rows, hashes or credentials and leaves state unchanged. Preserve existing authorized collaboration contracts.
- [ ] For schema changes verify fresh installation, forward migration and restore. For SQL, index, counter or cache changes compare cold and warm signing alone and with search and export, recording SQL work, invalidations, tail latency, errors and resource cost.
