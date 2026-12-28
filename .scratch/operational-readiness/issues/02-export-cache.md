# 02: Reproduce the frontend SQLite failure under concurrent export

**What to build:** Investigate the failed export from the [telemetry verification](../../../docs/telemetry-measurements.md). Establish the cause before changing the cache or enabling the workload.

**Blocked by:** None

**Status:** ready-for-agent

- [ ] Reproduce with concurrent authorized search and CSV export during warm signing, including collection off. Keep the failed attempt alongside reruns.
- [ ] Test simultaneous cache misses on the same key with the installed Doctrine implementation. Check the separate existence check and insert in `Doctrine_Cache_Db::_doSave` without recording keys, queries or values.
- [ ] Verify a focused fix with cold and warm mixed controls. Reconcile exported rows, pending and counted signings, SQL work, cache invalidations, errors and resource cost.

## Comments

Epic 7B observed one HTTP 500 with `Doctrine_Connection_Sqlite_Exception`, SQLSTATE 23000. No fatal PHP error. The frontend SQLite query cache uses a primary key on id. A check-then-insert race is a hypothesis, not a confirmed cause. The application stores this cache separately from MySQL. Do not suppress arbitrary database exceptions.
