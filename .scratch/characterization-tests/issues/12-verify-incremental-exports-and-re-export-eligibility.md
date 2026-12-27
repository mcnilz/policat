# 12: Verify incremental exports and re-export eligibility

**What to build:** An organizer can tell whether successive downloads cover all eligible records and why a previously downloaded record might return.

**Blocked by:** [11: Verify participant and subscriber exports](11-verify-participant-and-subscriber-exports.md)

**Status:** ready-for-agent

- [x] Exercise independent participant and subscriber histories. Verify a second increment without changes is empty and that one history does not consume the other.
- [x] Introduce newly eligible records between downloads. Compare row identities and multiplicities, require disjoint increments for unchanged records and reconcile their union with a full export at the same cutoff.
- [x] Separately exercise a supported update that may restore eligibility, including referral display changes where applicable. Check that unrelated rows remain excluded.
- [x] Record observed repeat eligibility and its historical rationale separately from accidental duplicates. Document exclusions and unresolved intent.

## Resolution

Implemented in 692c02a. Both `./characterize.ps1 -Scenario increments` and `./characterize.ps1 -Scenario increments-diagnostic` exited 0 on the application at 64d4f00. See [incremental download observations and limitations](../../../docs/incremental-exports.md).

The strict participant attempt returned HTTP 500 without consuming rows. In the diagnostic run the participant increments (12 + 2) matched all 14 full rows. Subscriber increments (2 + 1) matched all three full rows in both runs. No identities repeated within either history. Without changes the interface offered no new download.

Displaying the referral page changed one full CSV row and requeued only its previously completed mail export, consistent with 4a22099. Neither CSV history gained a new increment. The maintainer confirmed the [incremental CSV rule](../../../docs/incremental-exports.md#incremental-csv-rule). Later changes do not trigger another increment.
