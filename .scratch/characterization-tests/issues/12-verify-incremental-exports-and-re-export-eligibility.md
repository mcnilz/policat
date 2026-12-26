# 12: Verify incremental exports and re-export eligibility

**What to build:** An organizer can tell whether successive downloads cover all eligible records and why a previously downloaded record might return.

**Blocked by:** [11: Verify participant and subscriber exports](11-verify-participant-and-subscriber-exports.md)

**Status:** ready-for-agent

- [ ] Exercise independent participant and subscriber histories. Verify a second increment without changes is empty and that one history does not consume the other.
- [ ] Introduce newly eligible records between downloads. Compare row identities and multiplicities, require disjoint increments for unchanged records and reconcile their union with a full export at the same cutoff.
- [ ] Separately exercise a supported update that may restore eligibility, including referral display changes where applicable. Check that unrelated rows remain excluded.
- [ ] Record observed repeat eligibility and its historical rationale separately from accidental duplicates. Document exclusions and unresolved intent.
