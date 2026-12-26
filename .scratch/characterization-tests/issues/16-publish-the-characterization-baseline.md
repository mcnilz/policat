# 16: Publish the characterization baseline

**What to build:** A maintainer can reproduce the characterization suite and use its findings to evaluate a later revision.

**Blocked by:** [04: Characterize concurrent signing and confirmation](04-characterize-concurrent-signing-and-confirmation.md), [05: Characterize targeted actions and waves](05-characterize-targeted-actions-and-waves.md), [06: Verify reminder and pending deletion boundaries](06-verify-reminder-and-pending-deletion-boundaries.md), [07: Characterize unsubscribe and signing deletion](07-characterize-unsubscribe-and-signing-deletion.md), [08: Capture localized administration and widget workflows](08-capture-localized-administration-and-widget-workflows.md), [12: Verify incremental exports and re-export eligibility](12-verify-incremental-exports-and-re-export-eligibility.md), [15: Measure signing during concurrent search and export](15-measure-signing-during-concurrent-search-and-export.md)

**Status:** ready-for-agent

- [x] Run the functional suite from a clean disposable environment and repeat the separately invoked measurement protocol. Confirm the original smoke test remains independently usable.
- [x] Map every epic acceptance criterion to a command, scenario and observed result. Record revision, environment, exclusions, failed checks and measurement gaps explicitly.
- [x] Publish sanitized coverage and measurement summaries with separate sections for confirmed requirements, observed behavior, suspected defects and unresolved decisions. Include safe reproduction steps and record maintainer decisions beside findings.
- [x] Verify that cleanup preserves unrelated resources and shared reports contain no secrets, supporter details or raw artifacts. Identify unmet criteria before recommending epic closure.

## Resolution

After review, [repeat measurements with identical fixtures](../../../docs/matched-measurements.md) superseded the original timing comparison. The earlier report retains the functional coverage map and historical failures.

See the [coverage and repeat measurements](../../../docs/characterization-baseline.md) for bf26aff. All twelve functional scenarios, two SQL diagnostics, the single JMeter check and independent Epic 1 smoke and browser checks passed. Both four-run measurement series completed after repeating two failed confirmation batches. The intentional failure exited 1. Cleanup preserved the 16 unrelated volumes. Reports contain aggregate observations only. Screenshots remain local.

Strict participant downloads and campaign files remain unavailable. Intermittent HTTP 500 responses, duplicate pending rows and privacy findings remain open. No product fixes or policy changes are included.
