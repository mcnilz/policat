# 11: Verify participant and subscriber exports

**What to build:** A data owner can reconcile full downloads with the participation and subscription records they are entitled to receive.

**Blocked by:** [02: Characterize signing and verification modes](02-characterize-signing-and-verification-modes.md), [09: Verify campaign and widget access boundaries](09-verify-campaign-and-widget-access-boundaries.md)

**Status:** ready-for-agent

- [ ] Build an eligibility matrix across verification modes, opt-in choices, campaigns and widget owners. Include counted but unverified opt-ins explicitly.
- [ ] Prepare and retrieve full participant and subscriber downloads through ordinary authorized flows. Parse each output and compare row identities and multiplicities with the corresponding eligible set.
- [ ] Confirm denied users cannot prepare or retrieve another owner's data. Flag unexpected disclosures and ambiguous eligibility rules separately.
- [ ] Keep downloads local and report only safe differences. Provide a repeatable export workload and known row sets for incremental and concurrent checks.
