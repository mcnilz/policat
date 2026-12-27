# 23: Separate API v2 permissions

**What to build:** Let partners combine action counts without automatically granting access to participants or email hashes.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [x] Use isolated local API fixtures with external access still disabled. Verify authorized aggregate counts including partner offsets.
- [x] Check participant lists and email hashes independently with permitted, missing, revoked and wrong-action credentials. Aggregate access alone grants neither.
- [x] Verify denial returns no sensitive rows, hashes or credentials and leaves state unchanged. Preserve existing authorized collaboration contracts.
- [x] For schema changes verify fresh installation, forward migration and restore. For SQL, index, counter or cache changes compare cold and warm signing alone and with search and export, recording SQL work, invalidations, tail latency, errors and resource cost.

## Resolution

Partners verified three local signings plus seven partner signings, independent list and hash grants including authorization failure, revocation and wrong scope, authorized JSONP and unchanged offsets. Public names remain visible when explicitly enabled. See [API permissions](../../../docs/security.md#dashboard-and-public-delivery) and [measurements](../../../docs/security.md#response-isolation-measurements).
