# 08: Evaluate PHP-SPX for local profiling

**What to build:** Give maintainers a tested way to inspect a slow local signing request and return to the ordinary development runtime.

**Blocked by:** 02: Establish a repeatable signing baseline

**Status:** ready-for-agent

- [x] Check PHP-SPX compatibility with the isolated PHP 8.5 container. Record installation requirements, privileges, access restrictions and any compatibility blockers. Keep the default runtime independent of the profiler.
- [x] Profile a synthetic signing request and identify where time is spent. Inspect captured fields, storage and report access for sensitive data. Verify that unrelated clients cannot activate or read profiles.
- [x] Compare enabled and disabled runs using 02, including latency, throughput, memory, CPU and storage. Confirm signing outcomes remain equivalent.
- [x] Document the decision and verify start, selection, stop, capture removal and a clean unprofiled rerun where supported. Record any unsafe or unsupported step and keep raw profiles local.

## Resolution

The [SPX evaluation](../../../docs/performance-checks.md#local-profiling) records the failed installer, successful PHP 8.5 build, two profiled bursts, keyless controls and capture removal. The unprofiled smoke test passed afterwards. Keep SPX opt-in for synthetic requests.
