# 06: Verify downloads during concurrent signing

**What to build:** Let data owners resume filtered downloads and collect successive increments while new signings arrive, without gaps, duplicates or access to revoked data.

**Blocked by:** 02: Establish a repeatable signing baseline

**Status:** ready-for-agent

- [x] Prepare a multi-page full download, interrupt and resume it while supporters sign and confirm in the same scope. Compare eligible identities, language filters and order, CSV headers and values including distinct bounce fields.
- [x] Run successive participant and subscriber increments around concurrent writes and later consent. Verify separate download markers and account for each eligible change once across increments.
- [x] Check owner and campaign boundaries at preparation and retrieval. Deny unauthorized requests without advancing download state. Withdraw consent or delete a signing during preparation and verify affected files cannot be retrieved.
- [x] Capture plans for filtered pages and incremental selection and marking at representative volumes. Compare index use, estimated and observed work, ordering and elapsed time.
- [x] Use the paired runs from 02 to test one measured bottleneck if present. Preserve bounded work and record the decision with download times, signing latency, writes and storage.
- [x] If the schema changes, update the Doctrine schema, check generated output and verify fresh installation, forward migration and restoration before retaining the change.

## Comments

On `4403415` with the new `resumed` test files from `90014d8`, run
`./characterize.ps1 -Scenario resumed` on a fresh installation. As the action's
data owner, request an English subscriber CSV for 10,001 English and one German
verified opt-ins with no country. Expect a two-page preparation. Creation returned
HTTP 500 before any page or new submission. Supplying a country with identical
ownership passed. Restoring NULL reproduced the error. The form filtered the
single scalar result without first normalizing NULL to an array.

## Resolution

The [resumed export regression](../../../docs/performance-checks.md#search-and-downloads) reproduces the countryless HTTP 500 fixed in `90014d8`. All 15 scoped files rejected other accounts. Disjoint participant and subscriber increments reconciled to 14 and 3 rows respectively. Withdrawal blocked both partial and completed files. Keep page limits and schema. The [plans](../../../docs/performance-checks.md#mysql-plans) cover selection and marking.
