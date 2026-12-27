# 03: Separate unsubscribe and deletion links

**What to build:** Let supporters review and deliberately confirm exactly the withdrawal they requested.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Record lifetimes for both purposes before implementation. Generate separate securely random, protected credentials bound to purpose and signing. Verify localized links from actual mail.
- [ ] GET and HEAD are harmless. Test protected submission, swapped purposes, incorrect signing, expiry before cleanup, parallel requests and replay. No secret escapes via logs, traces, redirects or referrers.
- [ ] Unsubscribe preserves participation and search terms. Deletion removes the signing and derived terms, adjusts the count once and creates at most one applicable owner task. Keep an unaffected signing as control.
- [ ] For schema changes verify fresh installation, forward migration and restore. For SQL, index, counter or cache changes compare cold and warm signing alone and with search and export, recording SQL work, invalidations, tail latency, errors and resource cost.
