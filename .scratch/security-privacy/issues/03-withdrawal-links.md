# 03: Separate unsubscribe and deletion links

**What to build:** Let supporters review and deliberately confirm exactly the withdrawal they requested.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Record lifetimes for both purposes before implementation. Generate separate securely random, protected credentials bound to purpose and signing. Verify localized links from actual mail.
- [ ] GET and HEAD are harmless. Test protected submission, swapped purposes, incorrect signing, expiry before cleanup, parallel requests and replay. No secret escapes via logs, traces, redirects or referrers.
- [ ] Unsubscribe preserves participation and search terms. Deletion removes the signing and derived terms, adjusts the count once and creates at most one applicable owner task. Keep an unaffected signing as control.
- [x] For schema changes verify fresh installation, forward migration and restore. For SQL, index, counter or cache changes compare cold and warm signing alone and with search and export, recording SQL work, invalidations, tail latency, errors and resource cost.

## Comments

Withdrawal links use the [global settings and delivery rules](../../../docs/security.md#supporter-links-in-epic-6). The link-lifetimes scenario verified defaults, invalid values, restricted administration, effective overrides of 7/120/365 days, expiration and purpose, request and signing mismatches. [Matched workloads](../../../docs/security.md#local-measurements) completed without schema changes.

Withdrawal checked Mailpit links through real routing, preview methods, unprotected POST, swapped purposes, explicit approval, replay, search terms and a third unaffected signing. Concurrent withdrawal, localization and deployment diagnostics still require evidence.
