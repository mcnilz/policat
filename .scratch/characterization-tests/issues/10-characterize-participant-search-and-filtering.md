# 10: Characterize participant search and filtering

**What to build:** An organizer can reconcile search results and page boundaries with the signings visible to each authorized actor.

**Blocked by:** [03: Characterize retries, duplicates and opt-in changes](03-characterize-retries-duplicates-and-opt-in-changes.md), [09: Verify campaign and widget access boundaries](09-verify-campaign-and-widget-access-boundaries.md)

**Status:** ready-for-agent

- [ ] Use the retry and ownership scenarios to establish expected identity sets. Include pending, counted, verified and unverified opt-in records.
- [ ] Exercise normalized contact terms, combined filters, empty results and multiple pages. Compare identities and multiplicities across pages with the eligible fixture set.
- [ ] Check visibility after replacement or reuse of a signing. Compare search terms in storage with actual results and identify stale or missing entries.
- [ ] Verify participant and subscriber visibility per owner and campaign. Provide repeatable filtered searches with known outcomes for concurrent measurements.
