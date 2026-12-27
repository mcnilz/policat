# 02: Verify Doctrine models and maintenance on a fresh database

**What to build:** Let an operator initialize an empty installation, use generated models and run routine maintenance again after a project-only reset.

**Blocked by:** 01 Install PHP 8.5 from one shared lockfile

**Status:** ready-for-agent

- [x] Initialize the fresh schema 250 baseline on strict MySQL with synthetic data. Compare tables, indexes and foreign keys with the documented baseline.
- [x] Regenerate models in a disposable checkout and verify a synthetic action can be saved and read back with its widget. Trace differences to schema and generator inputs before changing generated output.
- [x] Discover and run cache clearing and statistics tasks. Verify cache repopulation and statistics against known records, including after reset and reinitialization. Check CLI output for corruption.
- [x] Record reproducible checks and any remaining compatibility warnings. Keep unrelated volumes untouched.

## Resolution

The two strict MySQL installations had the same schema 250 tables, indexes and foreign keys. Model regeneration produced byte-identical SQL. The browser saved and read an action with its widget on the regenerated models and repeated the workflow after a project-only reset. Cache clear and repopulation and the 24-hour totals were verified twice. See the [schema and maintenance evidence](../../../docs/php-modernization.md#reproduce-the-installation).
