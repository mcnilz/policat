# 06: Verify reminder and pending deletion boundaries

**What to build:** An organizer can tell when a pending signing becomes eligible for a reminder or cleanup and how retries affect that timing.

**Blocked by:** [01: Run an isolated characterization scenario](01-run-an-isolated-characterization-scenario.md)

**Status:** ready-for-agent

- [x] Use controlled time and synthetic records just before, exactly at and just after the default three-day reminder and fourteen-day deletion boundaries. Vary creation and last update independently.
- [x] Run the existing maintenance jobs and worker. Verify reminder selection by last update, prior mailing state and actual sink delivery, including a recently retried signing.
- [x] Verify pending deletion by creation time, changes to deletion totals and survival of counted controls. Distinguish record cleanup from validation link expiry.
- [x] Exercise repeat runs and batches beyond the configured limit. Reconcile processed and remaining records and check for duplicate reminders.

## Resolution

Implemented in 4d70d20. Ran `./characterize.ps1 -Scenario maintenance` against 371753b with a fresh schema and thirteen widget submissions plus one retry. See [maintenance characterization](../../../docs/maintenance-characterization.md) for controlled time and the full matrix.

The default three-day update and fourteen-day creation cutoffs both excluded equality. At a configured limit of two, cleanup removed two, one and zero rows and the petition deletion total reached three. The counted control survived. Recall queued two, one and zero messages. The worker delivered exactly three distinct reminders to Mailpit, excluding the prior reminder and retry. A link older than fourteen days worked before cleanup. A second link failed after its signing was deleted.
