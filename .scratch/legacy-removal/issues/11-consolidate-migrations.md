# 11: Consolidate historical database migrations

**What to build:** Finish Epic 4 with one reproducible starting point for new installations and future Doctrine migrations.

**Blocked by:** [10 · Verify the cleaned installation and retained workflows](10-verify-clean-installation.md)

**Status:** ready-for-agent

- [x] Inventory the 250 historical migrations and identify required schema and seed effects. Compare config/doctrine/schema.yml, generated models and SQL with the verified installation from ticket 10. Document the baseline version and the next migration number.
- [x] Replace the historical chain with the agreed baseline. Align migration metadata, fixtures, initializers, schema checks and contributor instructions. Retire obsolete files only after verifying that no runtime or setup path requires them. Preserve history in Git.
- [x] Install twice from empty isolated volumes without replaying historical migrations. Compare both installations to ticket 10, including required data, constraints, indexes and collations. Explain any intentional metadata differences.
- [x] Adapt `docker/local/check-database.ps1` to the new versions. Replace the manual SQL version update with a disposable forward migration through the Doctrine migration runner. Verify schema and data changes, automatic version tracking and a no-op second run. Restore the baseline and compare schema and data. Keep dumps local.
- [x] Repeat smoke, browser, statistics and functional checks on the final baseline. Document the next migration workflow and record evidence before closing the epic.

See the [Epic 4 scope and safeguards](../spec.md#scope-and-safeguards).

## Inventory

The last pre-consolidation commit `ccc3839` contains 250 files numbered 1 through 250 under `lib/migration/doctrine`. The current initializer creates the complete schema from the generated models and loads three fixtures. No historical migration class is referenced by the applications, task configuration or installer.

| Historical effect | Fresh installation |
| --- | --- |
| Table, column, relation, collation and index changes, including raw DDL in 40, 61 and 126 and the keyword index in 250 | Retained definitions in `config/doctrine/schema.yml`, regenerated classes and `data/sql/schema.sql`, checked against the installed metadata from ticket 10 |
| Subscription, wave and verification backfills in 34, 79 and 154 | No existing signings or waves |
| Activity, style, title, theme and message changes in 96, 97, 166, 174, 178, 196 and 197 | No existing actions, widgets or translations |
| Signing language, action text, campaign and publication state in 224 and 226 | No existing signing rows |
| Required initial records | `001_roles.yml` supplies system, admin and user permissions plus the admin group. `002_language.yml` supplies 20 languages. `fixtures.yml` sets version 0. The isolated initializer creates an active administrator with all three permissions. |

The old chain did not supply additional required seed records. The version row changes from 250 to 0 so Doctrine can number the next migration 1. Only the disposable container receives the example migration.

## Resolution

Clean checkout e3d0a7e and the reviewed checker at 763a758 both passed twice on empty volumes. The reference flag matched ticket 10 exactly for both installs. The generated DDL matched the tracked SQL. The seed group, administrator permissions, statistics totals and version row passed. Doctrine generated Version1 in a disposable copy with a sample column. The migration runner added the probe column, stored 42, renamed the synthetic campaign and advanced to 1. Its second run left the dump unchanged. Restoring version 0 reproduced the initial dump hash. The initial comparison tried an unavailable cmp binary. Both comparisons now use sha256sum inside MySQL. See [the workflow](../../../docs/local-development.md#database-baseline).

Smoke, both Symfony routers, browser assets, signing, Mailpit and the empty-provider task passed. All twelve regular scenarios, retained, both export diagnostics, the single JMeter check and expected forced failure passed. Parallel submissions still created two pending rows in each simultaneous pair. Verification counted one. Withdrawal still observed no owner notification. These historical findings remain open outside this epic. No performance comparison was made.
