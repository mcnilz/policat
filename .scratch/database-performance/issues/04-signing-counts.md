# 04: Verify public and 24-hour signing counts

**What to build:** Show supporters when their signing counts and give organizers accurate recent totals for each action and widget.

**Blocked by:** 02: Establish a repeatable signing baseline

**Status:** ready-for-agent

- [x] Measure time from eligibility to visible counter change for immediate and confirmation-based counting. Check retries, replay, later newsletter consent and withdrawal against durable state. Keep unconfirmed subscriptions private. Report actual delay separately from the test timeout.
- [x] Run the 24-hour count task on a fresh schema. Check its index hints against installed indexes and compare action and widget totals with known counted rows on both sides of the time boundary. Account separately for public count offsets.
- [x] Capture MySQL plans for public and daily counts at representative volumes. Compare index choice, estimated and observed work, ordering and elapsed time.
- [x] Use the paired runs from 02 to evaluate one demonstrated bottleneck if present. Record the decision with write cost, invalidations, visible delay and correctness of both totals.
- [x] If the schema changes, update the Doctrine schema, check generated output and verify fresh installation, forward migration and restoration before retaining the change.

## Resolution

The [counter checks and plans](../../../docs/performance-checks.md#widget-reads-and-counts) verify daily hints, widget isolation, public offsets and observed refresh times. Verification, retries, concurrent replay, maintenance and withdrawal passed. Keep the existing counters and schema.
