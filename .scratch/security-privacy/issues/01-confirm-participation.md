# 01: Confirm participation deliberately

**What to build:** Let supporters review the action before confirming once, even when a scanner or another browser opens the link.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Record the chosen confirmation lifetime before implementation. Use protected storage and securely random credentials bound to the signing and request. Enforce expiry independently of cleanup.
- [ ] Exercise generated links through real routing. GET and HEAD leave state untouched. Only a protected explicit submission succeeds. Wrong, expired and mismatched links disclose no participation.
- [ ] Preserve localized embeds, all six verification and opt-in combinations and prompt counter feedback. Check current terms, fields and closing dates. Resolve changed consent before altering widget version checks.
- [ ] Race and replay the same link and interrupt confirmation. Reconcile one transition, quota, thank-you mail and fixed target deliveries. Verify no credential in logs, traces, redirects or referrers.
- [ ] For schema changes verify fresh installation, forward migration and restore. For SQL, index, counter or cache changes compare cold and warm signing alone and with search and export, recording SQL work, invalidations, tail latency, errors and resource cost.
