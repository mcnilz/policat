# 03: Retire XHProf and XHGui

**What to build:** Remove the historical profiling integration from both applications and the development stack.

**Blocked by:** None

**Status:** ready-for-agent

- [x] Remove query-triggered profiling, UtilXhprof and dedicated XHGui, collector and storage configuration. Check build files and templates for stale references.
- [x] Verify both entry points and CLI tasks without profiling extensions. Preserve the measurement harness and document the handoff to Epic 7 for self-hosted production profiling.

See the [Epic 4 scope and safeguards](../spec.md#scope-and-safeguards).

## Resolution

Removed both front-controller hooks, helper and XHGui scripts. The active build and lock already excluded the extension and collector. The PHP module check found no XHProf. Smoke, the dashboard and widget browser flow, CLI statistics and the single JMeter scenario passed. Epic 7 owns self-hosted production profiling.
