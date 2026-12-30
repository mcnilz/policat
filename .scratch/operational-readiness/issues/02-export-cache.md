# 02: Reproduce the frontend SQLite failure under concurrent export

**What to build:** Investigate the failed export from the [telemetry verification](../../../docs/telemetry-measurements.md). Establish the cause before changing the cache or enabling the workload.

**Blocked by:** None

**Status:** ready-for-agent

- [x] Reproduce with concurrent authorized search and CSV export during warm signing, including collection off. Keep the failed attempt alongside reruns.
- [x] Test simultaneous cache misses on the same key with the installed Doctrine implementation. Check the separate existence check and insert in `Doctrine_Cache_Db::_doSave` without recording keys, queries or values.
- [x] Verify a focused fix with cold and warm mixed controls. Reconcile exported rows, pending and counted signings, SQL work, cache invalidations, errors and resource cost.

## Comments

Initial observation. Epic 7B observed one HTTP 500 with `Doctrine_Connection_Sqlite_Exception`, SQLSTATE 23000. No fatal PHP error. The frontend SQLite query cache uses a primary key on id. A check-then-insert race is a hypothesis, not a confirmed cause. The application stores this cache separately from MySQL. Do not suppress arbitrary database exceptions.

## Resolution

Run `./characterize.ps1 jmeter-mixed-warm -Telemetry off -QueryCacheRace`. A [test-only listener](../../../test/characterization/jmeter/query-race.php) inserts the same entry from another connection just before the export inserts it. With the stock cache at `ed86c9c` this reproduced HTTP 500 and SQLSTATE 23000 after four reads. All 19 submissions responded successfully, 18 were pending with queued mail, only the control counted and confirmations were skipped. This proves a failure mode consistent with the original incident. Its original interleaving was not recorded.

[FrontendQueryCache](../../../lib/cache/FrontendQueryCache.class.php) resolves the primary key conflict in one SQLite statement. The [compatibility check](../../../test/characterization/jmeter/query-cache.php) covers both readers, overwrite, expiry, clearing expiry and propagation of unrelated write errors. The forced collision passed twice. In the second run all 19 submissions and 15 of 18 confirmations overlapped both competing operations. See the [mixed controls](../../../docs/telemetry-measurements.md#sqlite-and-collector-regression-checks) for business outcomes and costs.
