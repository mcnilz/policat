# 09: Evaluate Reli for self-hosted production diagnostics

**What to build:** Let operators assess whether they can investigate selected PHP traffic on their own infrastructure without exporting supporter data.

**Blocked by:** 02: Establish a repeatable signing baseline

**Status:** ready-for-agent

- [ ] Rehearse attachment to the intended PHP 8.5 worker in an isolated production-like container using synthetic requests only. Identify required privileges, process scope and access boundaries. Record any blockers without weakening the default runtime.
- [ ] Check whether samples identify expensive work. Inspect captured data, visibility to other users, storage and cleanup. Keep captures local and report only sanitized findings.
- [ ] Compare matched runs from 02 with and without sampling. Report latency, throughput, CPU, memory, storage and any missing samples or changed outcomes.
- [ ] Document a tested procedure for selecting a worker, starting and stopping collection, removing captures and verifying ordinary service afterward, or explain what prevents safe use. State the recommendation and remaining risks. Exclude live traffic and cloud services.
