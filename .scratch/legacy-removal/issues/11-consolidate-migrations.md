# 11: Consolidate historical database migrations

**What to build:** Finish Epic 4 with one reproducible starting point for new installations and future Doctrine migrations.

**Blocked by:** [10 · Verify the cleaned installation and retained workflows](10-verify-clean-installation.md)

**Status:** ready-for-agent

- [ ] Inventory the 250 historical migrations and identify required schema and seed effects. Compare config/doctrine/schema.yml, generated models and SQL with the verified installation from ticket 10. Document the baseline version and the next migration number.
- [ ] Replace the historical chain with the agreed baseline. Align migration metadata, fixtures, initializers, schema checks and contributor instructions. Retire obsolete files only after verifying that no runtime or setup path requires them. Preserve history in Git.
- [ ] Install twice from empty isolated volumes without replaying historical migrations. Compare both installations to ticket 10, including required data, constraints, indexes and collations. Explain any intentional metadata differences.
- [ ] Adapt `docker/local/check-database.ps1` to the new versions. Replace the manual SQL version update with a disposable forward migration through the Doctrine migration runner. Verify schema and data changes, automatic version tracking and a no-op second run. Restore the baseline and compare schema and data. Keep dumps local.
- [ ] Repeat smoke, browser, statistics and functional checks on the final baseline. Document the next migration workflow and record evidence before closing the epic.

See the [Epic 4 scope and safeguards](../spec.md#scope-and-safeguards).
