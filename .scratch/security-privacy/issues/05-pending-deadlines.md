# 05: Expire pending signings and opt-ins separately

**What to build:** Give supporters one reminder and remove only the request that remains incomplete.

**Blocked by:** 04: Confirm newsletter consent independently

**Status:** ready-for-agent

- [x] Pending signings receive one reminder strictly after three days since update and are removed strictly after fourteen days since creation. Check a recent retry against both clocks.
- [x] For counted signings in both immediate modes and later opt-ins, remind once after three days and discard only outstanding consent after fourteen days from its request. Lack of verification alone triggers neither action.
- [x] Use the maintenance clock before, at and after deadlines with repeated bounded batches. Confirm or withdraw before follow-up. Stale links cannot restore expired consent. Verify mail, search terms and counts without logging addresses.
- [x] For schema changes verify fresh installation, forward migration and restore. For SQL, index, counter or cache changes compare cold and warm signing alone and with search and export, recording SQL work, invalidations, tail latency, errors and resource cost.

## Resolution

The [maintenance clock](../../../docs/maintenance-characterization.md) checked both immediate modes, including later requests, prior confirmation and cancellation, controls without opt-in, exact boundaries, stale approval, stable terms and one reminder per eligible address in Mailpit. Verification passed all six submission combinations. [Fresh installations](../../../docs/local-development.md#database-baseline) matched, including a forward probe and restore. Version1 migrated the Version0 demo, then the runner found no remaining work. Restoration produced an identical dump. A second migration fixture checked that a pending later choice retained its exact request time. [Matched workloads](../../../docs/security.md#wave-and-subscriber-measurements) include the index.
