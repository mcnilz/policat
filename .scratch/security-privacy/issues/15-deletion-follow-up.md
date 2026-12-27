# 15: Follow up unresolved deletion tasks

**What to build:** Let administrators limit how long unresolved deletion tasks retain personal data.

**Blocked by:** 13: Deliver a private deletion task

**Status:** ready-for-agent

- [x] Configure deadlines centrally. Default to owner reminders on days 7 and 14 and administrator escalation on day 21 from each task's creation. All notices omit supporter data.
- [x] On day 30 by default remove all personal data including email while keeping unresolved and escalated status. Verify dashboard and durable records.
- [x] Test changed settings, staggered tasks, repeated maintenance around each cutoff and early closure. Closure deletes the task and stops follow-up. Notification grouping cannot shift deadlines.
- [x] For schema changes verify fresh installation, forward migration and restore. For SQL, index, counter or cache changes compare cold and warm signing alone and with search and export, recording SQL work, invalidations, tail latency, errors and resource cost.

## Resolution

The isolated job and dashboard verified defaults and central overrides, staggered tasks, closure during a retry delay and redaction while retaining an unresolved escalation. A repeated pass produced no duplicate messages. See [maintenance](../../../docs/withdrawal.md#deletion-task-maintenance) and [measurements](../../../docs/security.md#mail-cancellation-and-deletion-notice-measurements).
