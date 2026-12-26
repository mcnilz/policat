# 02: Characterize signing and verification modes

**What to build:** An organizer can see how each verification setting and subscription choice affects a signing from submission through email processing.

**Blocked by:** [01: Run an isolated characterization scenario](01-run-an-isolated-characterization-scenario.md)

**Status:** ready-for-agent

- [ ] Exercise required verification, verification only for subscribers and no requirement, each with and without opt-in. Start each case from a known count.
- [ ] After submission, worker execution and confirmation where offered, compare count eligibility, verification and subscription independently in administration and persisted records. Check the public counter within the documented refresh interval.
- [ ] Reconcile search terms, quota changes and queued and captured messages for each case. Obtain links only from the matching Mailpit message.
- [ ] Compare observations with the six hypotheses in the spec. Record actual mail delivery when verification is optional and flag discrepancies without changing product behavior.
