# 06: Verify downloads during concurrent signing

**What to build:** Let data owners resume filtered downloads and collect successive increments while new signings arrive, without gaps, duplicates or access to revoked data.

**Blocked by:** 02: Establish a repeatable signing baseline

**Status:** ready-for-agent

- [ ] Prepare a multi-page full download, interrupt and resume it while supporters sign and confirm in the same scope. Compare eligible identities, language filters and order, CSV headers and values including distinct bounce fields.
- [ ] Run successive participant and subscriber increments around concurrent writes and later consent. Verify separate download markers and account for each eligible change once across increments.
- [ ] Check owner and campaign boundaries at preparation and retrieval. Deny unauthorized requests without advancing download state. Withdraw consent or delete a signing during preparation and verify affected files cannot be retrieved.
- [ ] Capture plans for filtered pages and incremental selection and marking at representative volumes. Compare index use, estimated and observed work, ordering and elapsed time.
- [ ] Use the paired runs from 02 to test one measured bottleneck if present. Preserve bounded work and record the decision with download times, signing latency, writes and storage.
- [ ] If the schema changes, update the Doctrine schema, check generated output and verify fresh installation, forward migration and restoration before retaining the change.
