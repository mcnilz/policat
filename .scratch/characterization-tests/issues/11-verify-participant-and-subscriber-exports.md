# 11: Verify participant and subscriber exports

**What to build:** A data owner can reconcile full downloads with the participation and subscription records they are entitled to receive.

**Blocked by:** [02: Characterize signing and verification modes](02-characterize-signing-and-verification-modes.md), [09: Verify campaign and widget access boundaries](09-verify-campaign-and-widget-access-boundaries.md)

**Status:** ready-for-agent

- [x] Build an eligibility matrix across verification modes, opt-in choices, campaigns and widget owners. Include counted but unverified opt-ins explicitly.
- [x] Prepare and retrieve full participant and subscriber downloads through ordinary authorized flows. Parse each output and compare row identities and multiplicities with the corresponding eligible set.
- [x] Confirm denied users cannot prepare or retrieve another owner's data. Flag unexpected disclosures and ambiguous eligibility rules separately.
- [x] Keep downloads local and report only safe differences. Provide a repeatable export workload and known row sets for incremental and concurrent checks.

## Resolution

Implemented in 617e758. Both `./characterize.ps1 -Scenario exports` and `./characterize.ps1 -Scenario exports-diagnostic` exited 0 on the application at 3f9fc9d. See the [eligibility matrix and reusable workload](../../../docs/export-characterization.md).

The strict baseline yielded five subscriber files. Nine participant requests failed at creation and two campaign subscriber requests failed at preparation with HTTP 500. In the separate disposable diagnostic without STRICT_TRANS_TABLES seven participant and five subscriber files matched. All four campaign preparations failed with HTTP 500. No campaign file could be verified. No product or default SQL setting changed.

Each run denied 68 unauthorized creation attempts. All five other accounts failed to process or retrieve each available file (50 strict and 120 diagnostic denials). The checked records remained unchanged by denied requests. No cross-owner disclosure was observed. Counted unverified opt-ins appeared in subscriber files. The maintainer later classified this as a [bug](../../../docs/export-characterization.md#subscriber-export-rule).
