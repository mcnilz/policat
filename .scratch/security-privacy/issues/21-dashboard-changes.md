# 21: Protect dashboard changes

**What to build:** Let authorized managers edit their own resources while preventing forged or out-of-scope changes.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Inventory dashboard mutations and check campaign, action, target list and widget changes with authorized, limited and unrelated users.
- [ ] Exercise missing, invalid and cross-session CSRF credentials and direct cross-owner requests. Denial leaves records, permissions and side effects unchanged.
- [ ] Verify authorized localized changes persist. Review parameter binding for affected queries and record remaining gaps.
- [ ] For schema changes verify fresh installation, forward migration and restore. For SQL, index, counter or cache changes compare cold and warm signing alone and with search and export, recording SQL work, invalidations, tail latency, errors and resource cost.
