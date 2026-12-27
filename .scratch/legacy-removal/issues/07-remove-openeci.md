# 07: Remove OpenECI

**What to build:** Retire the custom action type and retain general referral tracking.

**Blocked by:** None

**Status:** ready-for-agent

- [ ] First separate the OpenECI-specific CSV assertion from shared behavior in the [incremental download scenario](../../../docs/incremental-exports.md). Exercise retained referral behavior on a supported action and verify independent CSV histories.
- [ ] Remove the external form, routes, settings, channel handling, counter imports, CLI task and cron entry. Identify obsolete schema fields for ticket 09. Verify ordinary widget counts, API offsets and confirmation flows.

See the [Epic 4 scope and safeguards](../spec.md#scope-and-safeguards).
