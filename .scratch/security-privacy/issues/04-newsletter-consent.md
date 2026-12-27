# 04: Confirm newsletter consent independently

**What to build:** Let a counted participant opt in later without losing a verified participation or granting consent through an earlier link.

**Blocked by:** 02: Prevent duplicate participation and replay

**Status:** ready-for-agent

- [x] Exercise all three validation modes with and without initial consent. Required participation starts pending. Both immediate modes count at submission. Preserve their existing validation mail rules.
- [x] A later request preserves signing identity, verification, search terms and public and administrative totals. The new choice remains outstanding until specifically confirmed.
- [x] Race confirmation and replay across links. Earlier unrelated credentials cannot approve a new choice. Withdrawal invalidates outstanding consent. Verify durable state and messages in the local sink.
- [x] For schema changes verify fresh installation, forward migration and restore. For SQL, index, counter or cache changes compare cold and warm signing alone and with search and export, recording SQL work, invalidations, tail latency, errors and resource cost.

## Resolution

Verification passed all six combinations. [Retries](../../../docs/retries.md) checked a later request on a verified participant, an unrelated earlier credential, concurrent approvals of distinct links, replay, terms, counters and Mailpit. Withdrawal cancelled a subsequent outstanding choice through its own mail link and rejected stale approvals while preserving the original signing. The separate path uses the existing fields and transaction and skips participation effects. No schema, index, counter or cache changes.
