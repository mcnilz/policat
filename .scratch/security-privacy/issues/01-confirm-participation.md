# 01: Confirm participation deliberately

**What to build:** Let supporters review the action before confirming once, even when a scanner or another browser opens the link.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [x] Record the chosen confirmation lifetime before implementation. Use protected storage and securely random credentials bound to the signing and request. Enforce expiry independently of cleanup.
- [x] Exercise generated links through real routing. GET and HEAD leave state untouched. Only a protected explicit submission succeeds. Wrong, expired and mismatched links disclose no participation.
- [x] Preserve localized embeds, all six verification and opt-in combinations and prompt counter feedback. Check current terms, fields and closing dates. Resolve changed consent before altering widget version checks.
- [x] Race and replay the same link and interrupt confirmation. Reconcile one transition, quota, thank-you mail and fixed target deliveries. Verify no credential in logs, traces, redirects or referrers.
- [x] For schema changes verify fresh installation, forward migration and restore. For SQL, index, counter or cache changes compare cold and warm signing alone and with search and export, recording SQL work, invalidations, tail latency, errors and resource cost.

## Comments

Confirmation links use the [global settings and delivery rules](../../../docs/security.md#supporter-links-in-epic-6). The link-lifetimes scenario verified defaults, invalid values, restricted administration, effective overrides of 7/120/365 days, expiration and purpose, request and signing mismatches. [Matched workloads](../../../docs/security.md#local-measurements) completed without schema changes.

Verification passed all six modes with preview, unprotected POST, explicit approval and replay. Three overlapping same-link races each accepted one request. Withdrawal forced a database failure on confirmation and checked rollback before retry.

## Resolution

Open-form verified that the current closing date, required address fields and consent apply to a previously opened form while a wording-only change leaves the URL usable. Localization confirmed a German embed. Fixed-delivery verified cross-browser proof rejection, a single counted signing, unchanged quota with billing disabled and one fixed target message despite concurrent approval and replay. Expiring-links checked the German review forms from Mailpit, wrong signing IDs and expiry between preview and POST for all three purposes without cleanup. The local service log scan found no complete credentials. No link appeared in the observed referrers or redirect headers. The [test notes](../../../docs/verification.md#deliberate-confirmation-checks) and [workload results](../../../docs/security.md#local-measurements) cover the isolated stack. Production proxy and trace policy require separate deployment review.
