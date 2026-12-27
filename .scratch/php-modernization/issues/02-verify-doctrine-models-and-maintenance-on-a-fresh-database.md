# 02: Verify Doctrine models and maintenance on a fresh database

**What to build:** Let an operator initialize an empty installation, use generated models and run routine maintenance again after a project-only reset.

**Blocked by:** 01 Install PHP 8.5 from one shared lockfile

**Status:** ready-for-agent

- [ ] Initialize the fresh schema 250 baseline on strict MySQL with synthetic data. Compare tables, indexes and foreign keys with the documented baseline.
- [ ] Regenerate models in a disposable checkout and verify a synthetic action can be saved and read back with its widget. Trace differences to schema and generator inputs before changing generated output.
- [ ] Discover and run cache clearing and statistics tasks. Verify cache repopulation and statistics against known records, including after reset and reinitialization. Check CLI output for corruption.
- [ ] Record reproducible checks and any remaining compatibility warnings. Keep unrelated volumes untouched.
