# 18: Restrict subscriber exports and handoff

**What to build:** Give owners complete exports of eligible subscriptions and prevent premature newsletter transfers.

**Blocked by:** 04: Confirm newsletter consent independently

**Status:** ready-for-agent

- [x] Enforce ownership, counted status, verified address and confirmed current opt-in for full and incremental exports and the isolated newsletter handoff. Cover all modes and later consent.
- [x] Export before confirmation and again after it. Compare exact identities under concurrent preparation. Newly eligible addresses appear once in the next increment and successive increments are disjoint.
- [x] Preserve participant exports, counts, CSV headers and order. Verify bounce_error and bounce_related_to by column name using distinct nonempty synthetic values. Keep live provider traffic disabled.
- [x] For schema changes verify fresh installation, forward migration and restore. For SQL, index, counter or cache changes compare cold and warm signing alone and with search and export, recording SQL work, invalidations, tail latency, errors and resource cost.

## Resolution

Exports checked 15 authorized files and denied unrelated users. Increments verified disjoint participant and subscriber histories, confirmation between exports, distinct bounce columns, a revocation between assignment and preparation and simultaneous full preparations. The isolated handoff query exercised all modes. Retries confirmed a later choice through HTTP and downloaded it. Withdrawal excluded an outstanding later choice. No provider was configured. [Matched measurements](../../../docs/security.md#wave-and-subscriber-measurements) cover the SQL changes.
