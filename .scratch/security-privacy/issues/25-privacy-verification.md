# 25: Verify integrated privacy safeguards

**What to build:** Give maintainers evidence that the combined workflows protect supporters and identify any release blockers.

**Blocked by:** 03: Separate unsubscribe and deletion links, 05: Expire pending signings and opt-ins separately, 06: Confirm only new wave recipients, 08: Protect public signing locally, 11: Cancel unsent mail on withdrawal, 12: Honor hard bounce policy, 14: Group additional deletion notices, 15: Follow up unresolved deletion tasks, 16: Enforce data access by role, 17: Restrict subscriber lists and search, 18: Restrict subscriber exports and handoff, 19: Revoke and expire export files, 20: Protect accounts and sessions, 21: Protect dashboard changes, 22: Serve content and uploads safely, 23: Separate API v2 permissions, 24: Isolate private responses and errors

**Status:** ready-for-agent

- [x] Run combined synthetic browser, HTTP and CLI scenarios through real local routing, MySQL and Mailpit. Include concurrent confirmation, later consent and expiry, withdrawal during retries and waves, revoked exports and independent owner follow-up.
- [x] Reconcile identities, counts, search terms, quota, deliveries and files. Check account, API and cache isolation, private errors, local bot protection, secret restrictions and absence of external traffic.
- [x] Document access, retention, cleanup and residual exposure by store including hashes, derived terms, mail, downloads, tickets, caches, logs and backups. Distinguish external copies and unverified controls from tested deletion.
- [x] Review fresh installation, migration and restoration evidence and matched workload results. Retain failed attempts and distinguish known Epic 7 failures. Record unresolved risks and block release on sensitive exposure without closing the parent.

## Resolution

All 38 functional scenarios and four measured profiles completed, including the reruns recorded in [integrated verification](../../../docs/security.md#integrated-verification). The [storage inventory](../../../docs/security.md#retention-and-release-checks) distinguishes operator duties and external copies. No unresolved unauthorized sensitive access was observed in the tested scenarios. This does not clear production release. The maintenance interruption remains unexplained. Historical signing failures remain under Epic 7.
