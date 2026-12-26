# 06: Verify reminder and pending deletion boundaries

**What to build:** An organizer can tell when a pending signing becomes eligible for a reminder or cleanup and how retries affect that timing.

**Blocked by:** [01: Run an isolated characterization scenario](01-run-an-isolated-characterization-scenario.md)

**Status:** ready-for-agent

- [ ] Use controlled time and synthetic records just before, exactly at and just after the default three-day reminder and fourteen-day deletion boundaries. Vary creation and last update independently.
- [ ] Run the existing maintenance jobs and worker. Verify reminder selection by last update, prior mailing state and actual sink delivery, including a recently retried signing.
- [ ] Verify pending deletion by creation time, changes to deletion totals and survival of counted controls. Distinguish record cleanup from validation link expiry.
- [ ] Exercise repeat runs and batches beyond the configured limit. Reconcile processed and remaining records and check for duplicate reminders.
