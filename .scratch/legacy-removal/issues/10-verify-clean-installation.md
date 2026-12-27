# 10: Verify the cleaned installation and retained workflows

**What to build:** Capture the post-removal schema and functional reference for the final consolidation.

**Blocked by:** [09 · Remove unused dependencies and schema objects](09-clean-up-dependencies-and-schema.md)

**Status:** ready-for-agent

- [ ] Build from a clean checkout, install twice from empty volumes and run the [database checks](../../../docs/local-development.md). Record the schema version, tables, columns, indexes, foreign keys, collations, SQL modes and required seed data without personal data.
- [ ] Run smoke, browser and [functional checks](../../../docs/characterization-baseline.md) with local mail only. Check both applications, CLI, counters, access, full and incremental exports and retained billing. Record failures separately and resolve regressions before consolidation.

See the [Epic 4 scope and safeguards](../spec.md#scope-and-safeguards).
