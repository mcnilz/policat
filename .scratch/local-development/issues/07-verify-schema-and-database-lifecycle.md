# 07: Verify schema and database lifecycle

**What to build:** A maintainer can reproduce the schema and prove that a disposable database can be changed and restored safely.

**Blocked by:** [06: Initialize a fresh database and administrator](06-initialize-a-fresh-database-and-administrator.md)

**Status:** ready-for-agent

- [ ] Compare two independent fresh installations for schema, baseline version and synthetic fixture equivalence, allowing generated credentials and other documented variable values to differ.
- [ ] Record MySQL version, SQL mode, charset and collation. Compare tables, foreign keys, reserved identifiers and actual index names with the generated schema.
- [ ] Run the 24-hour statistics task against synthetic signings inside and outside the time window and verify expected petition and widget totals.
- [ ] Back up a disposable installation, apply a forward test migration, verify the change, then restore and compare the original schema, version and records. Document repeatable commands.
