# 10: Verify the cleaned installation and retained workflows

**What to build:** Capture the post-removal schema and functional reference for the final consolidation.

**Blocked by:** [09 · Remove unused dependencies and schema objects](09-clean-up-dependencies-and-schema.md)

**Status:** ready-for-agent

- [x] Build from a clean checkout, install twice from empty volumes and run the [database checks](../../../docs/local-development.md). Record the schema version, tables, columns, indexes, foreign keys, collations, SQL modes and required seed data without personal data.
- [x] Run smoke, browser and [functional checks](../../../docs/characterization-baseline.md) with local mail only. Check both applications, CLI, counters, access, full and incremental exports and retained billing. Record failures separately and resolve regressions before consolidation.

See the [Epic 4 scope and safeguards](../spec.md#scope-and-safeguards).

## Resolution

The clean checkout at 5db2ad6 built the assets and runtime and passed init, smoke, Mailpit, browser confirmation, CLI export, statistics and both empty-volume installs at version 250. The generated DDL in data/sql/schema.sql records all definitions. MySQL 8.4.13 used the strict modes and collations in docs/local-development.md. Both runs reported 64 tables, 651 columns, 239 indexes, 112 foreign keys, 20 languages, three permissions and a synthetic active super administrator. Schema and seed SHA-256 excluding migration metadata was ADEBB265DC7F6CB4D506FE36D382F29EB94D21BDFC91F5C97A1BCC0736C670B8.

All twelve regular scenarios, both SQL diagnostics and single JMeter passed. The first concurrency run missed the required overlap in one pair. The isolated rerun passed and reproduced the known duplicate pending signings. Withdrawal again observed no owner notification. The follow-up retained and increments checks at 06eaaf3 include the corrected copy workflow and model-generated referral code. No external traffic or delivery was required.
