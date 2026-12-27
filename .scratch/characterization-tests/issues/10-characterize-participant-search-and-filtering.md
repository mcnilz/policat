# 10: Characterize participant search and filtering

**What to build:** An organizer can reconcile search results and page boundaries with the signings visible to each authorized actor.

**Blocked by:** [03: Characterize retries, duplicates and opt-in changes](03-characterize-retries-duplicates-and-opt-in-changes.md), [09: Verify campaign and widget access boundaries](09-verify-campaign-and-widget-access-boundaries.md)

**Status:** ready-for-agent

- [x] Use the retry and ownership scenarios to establish expected identity sets. Include pending, counted, verified and unverified opt-in records.
- [x] Exercise normalized contact terms, combined filters, empty results and multiple pages. Compare identities and multiplicities across pages with the eligible fixture set.
- [x] Check visibility after replacement or reuse of a signing. Compare search terms in storage with actual results and identify stale or missing entries.
- [x] Verify participant and subscriber visibility per owner and campaign. Provide repeatable filtered searches with known outcomes for concurrent measurements.

## Resolution

Implemented in fcf5c48. `./characterize.ps1 -Scenario search` passed on the strict isolated schema at 9bd12d1 with the new scenario. See [search observations and the reusable filtered request](../../../docs/search-characterization.md).

All 16 authorized routes matched the expected identities for the 19-record fixture. Counted unverified opt-ins appeared within their owner's subscriber scope. Both participant and subscriber searches returned 41 additional identities exactly once across pages of 20, 20 and one. The combined campaign filter returned the same 12 participants before and after the additions.

The maintainer subsequently confirmed that [subscriber lists and searches](../../../docs/search-characterization.md#subscriber-visibility-decision) must exclude unconfirmed opt-ins and report their count separately.

A public retry replaced the pending signing. Six searches per stage matched the pending totals and visible rows before replacement, after replacement and after confirmation via Mailpit. The original surname stopped matching on replacement. All three current terms were present at each stage, with no orphan terms.
