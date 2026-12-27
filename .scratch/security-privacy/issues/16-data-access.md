# 16: Enforce data access by role

**What to build:** Let members use authorized participant views without obtaining restricted subscriber data or substitute exports.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Check two campaigns, separate widget owners, limited members and unrelated accounts across campaign, action and widget scopes. Hide unavailable subscriber controls.
- [ ] Direct unauthorized subscriber list, search, preparation and download requests return HTTP 403 without participant fallback, new files, download records or incremental changes.
- [ ] Recheck access after role changes on existing links. Verify authorized participant requests and appropriately scoped subscriber access separately.
- [ ] For schema changes verify fresh installation, forward migration and restore. For SQL, index, counter or cache changes compare cold and warm signing alone and with search and export, recording SQL work, invalidations, tail latency, errors and resource cost.
