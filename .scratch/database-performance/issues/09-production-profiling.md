# 09: Evaluate Reli for self-hosted production diagnostics

**What to build:** Let operators assess whether they can investigate selected PHP traffic on their own infrastructure without exporting supporter data.

**Blocked by:** 02: Establish a repeatable signing baseline

**Status:** ready-for-agent

- [x] Rehearse attachment to the intended PHP 8.5 worker in an isolated production-like container using synthetic requests only. Identify required privileges, process scope and access boundaries. Record any blockers without weakening the default runtime.
- [x] Check whether samples identify expensive work. Inspect captured data, visibility to other users, storage and cleanup. Keep captures local and report only sanitized findings.
- [x] Compare matched runs from 02 with and without sampling. Report latency, throughput, CPU, memory, storage and any missing samples or changed outcomes.
- [x] Document a tested procedure for selecting a worker, starting and stopping collection, removing captures and verifying ordinary service afterward, or explain what prevents safe use. State the recommendation and remaining risks. Exclude live traffic and cloud services.

## Resolution

The [Reli rehearsal](../../../docs/performance-checks.md#reli) records denied attachment, a logging setup failure, three incomplete captures and successful single-worker sampling in a bounded networkless sidecar. Ordinary smoke passed after initial removal. Keep live profiling disabled pending review of memory failures, process privileges and log access.
