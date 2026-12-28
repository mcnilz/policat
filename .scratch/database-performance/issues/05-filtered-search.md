# 05: Verify filtered search during signing bursts

**What to build:** Let organizers find newly eligible participants during a burst while keeping subscriber searches limited to confirmed choices within the viewer's scope.

**Blocked by:** 02: Establish a repeatable signing baseline

**Status:** ready-for-agent

- [x] Submit and confirm synthetic signings through the widget during filtered searches. Check expected identities and normalized search terms after each transition, including a retry. Verify search visibility independently of the HTTP result.
- [x] Compare participant and subscriber results across campaigns, widget owners and restricted accounts. Check immediate counting, later opt-in, confirmation and withdrawal. Verify filters and ordering across pages.
- [x] Capture MySQL plans for representative broad and selective searches. Compare selected indexes, estimated and observed work, ordering and elapsed time. Include the cost of indexing new signings.
- [x] Use the paired runs from 02 to test one measured bottleneck if present. Record the decision with search latency, signing write cost, index storage and result equivalence.
- [x] If the schema changes, update the Doctrine schema, check generated output and verify fresh installation, forward migration and restoration before retaining the change.

## Resolution

The [search checks and plans](../../../docs/performance-checks.md#search-and-downloads) cover retry terms, same-action confirmation, ordering and storage. All 84 access cases, immediate counting, later opt-in and withdrawal passed. The [baseline](../../../docs/performance-baseline.md) reports paired search latency and signing writes. No change to search indexes or eligibility.
