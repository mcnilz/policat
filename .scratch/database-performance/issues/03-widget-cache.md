# 03: Verify widget caching across action edits

**What to build:** Keep localized widgets current during a busy campaign while allowing supporters to finish a form opened before a wording edit.

**Blocked by:** 02: Establish a repeatable signing baseline

**Status:** ready-for-agent

- [ ] Load a widget cold and warm, edit the action and reload the embed. Verify the current version and language. Submit the earlier form after a wording-only edit and separately verify current field, consent and closing rules still apply.
- [ ] Measure the share of public reads reaching PHP separately from SQL per PHP request. Identify active cache stores and compare hits, misses, tag changes and invalidations after edits and signing activity.
- [ ] Repeat the host and user isolation checks with warm caches. Verify private responses and errors cannot be reused across requests from different users or hosts.
- [ ] Use the paired runs from 02 to test one measured source of unnecessary work if found. Preserve targeted activity updates and record the decision, including counter freshness and invalidation cost.
- [ ] If the schema changes, update the Doctrine schema, check generated output and verify fresh installation, forward migration and restoration before retaining the change.
