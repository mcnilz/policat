# 16: Enforce data access by role

**What to build:** Let members use authorized participant views without obtaining restricted subscriber data or substitute exports.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [x] Check two campaigns, separate widget owners, limited members and unrelated accounts across campaign, action and widget scopes. Hide unavailable subscriber controls.
- [x] Direct unauthorized subscriber list, search, preparation and download requests return HTTP 403 without participant fallback, new files, download records or incremental changes.
- [x] Recheck access after role changes on existing links. Verify authorized participant requests and appropriately scoped subscriber access separately.
- [x] For schema changes verify fresh installation, forward migration and restore. For SQL, index, counter or cache changes compare cold and warm signing alone and with search and export, recording SQL work, invalidations, tail latency, errors and resource cost.

## Resolution

The access scenario first failed on the HTTP status of a denied AJAX request. After the change, Chromium verified all 84 combinations and 15 authorized files. Every other account received HTTP 403. Transferring campaign and widget ownership also denied the former owners processing and retrieval without changing stored data or files. Search, exports and increments passed separately. The change uses existing permission checks and relations without modifying SQL, schema, counters or caching. Subscriber eligibility remains tracked in 17 and 18.
