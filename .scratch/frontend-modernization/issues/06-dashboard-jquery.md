# 06: Modernize dashboard and pledge jQuery usage

**What to build:** Keep organizers and pledge contacts productive with a maintained runtime or native browser behavior.

**Blocked by:** 04: Simplify and secure the asset build

**Status:** ready-for-agent

- [x] Trace the entry point named 3.1 that serves 3.4.1. Replace or remove the old runtime, preserving required load order and independent widget behavior.
- [x] Log in, create a campaign and action, edit and save a translation, reopen it and create a widget. Exercise dynamically initialized editors, selectors and previews before their individual migrations.
- [x] Open a synthetic pledge contact page, submit a response and verify the resulting state. Check both frontend layouts for script errors, missing assets and visual regressions.
- [x] Compare direct and transitive counts with the previous build, including separately supplied inputs in the review. Prefer native features or small local code. Justify retained or new dependencies by adoption, maintenance, provenance, transitive cost, audit results and license. Preserve notices.

## Resolution

[Runtime, active layout, pledge submission and editor checks](../../../docs/frontend-build.md#06--dashboard-and-pledge). The unconfigured layout has no public journey.
