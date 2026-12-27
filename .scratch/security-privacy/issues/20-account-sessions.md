# 20: Protect accounts and sessions

**What to build:** Let users securely sign in, reset passwords and end access from stale sessions.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Review Guard password checks and fallback behavior for clean installations. Verify valid login and safe denial for invalid credentials without exposing secrets.
- [ ] Exercise password reset through local mail including expired and replayed links. Verify credential changes invalidate obsolete access.
- [ ] Check session renewal on authentication, logout and role changes across independent clients. Former permissions cannot be reused on direct requests. Inspect cookies and redacted diagnostics.
- [ ] For schema changes verify fresh installation, forward migration and restore. For SQL, index, counter or cache changes compare cold and warm signing alone and with search and export, recording SQL work, invalidations, tail latency, errors and resource cost.
