# 02: Characterize signing and verification modes

**What to build:** An organizer can see how each verification setting and subscription choice affects a signing from submission through email processing.

**Blocked by:** [01: Run an isolated characterization scenario](01-run-an-isolated-characterization-scenario.md)

**Status:** ready-for-agent

- [x] Exercise required verification, verification only for subscribers and no requirement, each with and without opt-in. Start each case from a known count.
- [x] After submission, worker execution and confirmation where offered, compare count eligibility, verification and subscription independently in administration and persisted records. Check the public counter within the documented refresh interval.
- [x] Reconcile search terms, quota changes and queued and captured messages for each case. Obtain links only from the matching Mailpit message.
- [x] Compare observations with the six hypotheses in the spec. Record actual mail delivery when verification is optional and flag discrepancies without changing product behavior.

## Resolution

Implemented in bc24251. Both `./characterize.ps1 -Scenario verification` and the original `./characterize.ps1 -Scenario signing` passed on the application at dce6b01. See the [six observed journeys](../../../docs/verification.md) for reproduction, hypotheses and scope.

Each petition started at zero. Four signings counted immediately and two waited for confirmation. Mailpit captured five messages from the real worker, including both optional cases. Only the subscribers-only setting without opt-in skipped delivery. All five links verified the original rows. Subscription choices, three matching search terms per signing and quota balances remained stable. The administration view agreed on totals and visible flags. Pending rows were hidden. All six public counters reached one within the refresh allowance. No discrepancy with the starting hypotheses was observed.
