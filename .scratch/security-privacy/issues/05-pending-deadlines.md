# 05: Expire pending signings and opt-ins separately

**What to build:** Give supporters one reminder and remove only the request that remains incomplete.

**Blocked by:** 04: Confirm newsletter consent independently

**Status:** ready-for-agent

- [ ] Pending signings receive one reminder strictly after three days since update and are removed strictly after fourteen days since creation. Check a recent retry against both clocks.
- [ ] For counted signings in both immediate modes and later opt-ins, remind once after three days and discard only outstanding consent after fourteen days from its request. Lack of verification alone triggers neither action.
- [ ] Use the maintenance clock before, at and after deadlines with repeated bounded batches. Confirm or withdraw before follow-up. Stale links cannot restore expired consent. Verify mail, search terms and counts without logging addresses.
- [ ] For schema changes verify fresh installation, forward migration and restore. For SQL, index, counter or cache changes compare cold and warm signing alone and with search and export, recording SQL work, invalidations, tail latency, errors and resource cost.
