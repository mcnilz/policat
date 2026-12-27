# 07: Remove OpenECI

**What to build:** Retire the custom action type and retain general referral tracking.

**Blocked by:** None

**Status:** ready-for-agent

- [x] First separate the OpenECI-specific CSV assertion from shared behavior in the [incremental download scenario](../../../docs/incremental-exports.md). Exercise retained referral behavior on a supported action and verify independent CSV histories.
- [x] Remove the external form, routes, settings, channel handling, counter imports, CLI task and cron entry. Identify obsolete schema fields for ticket 09. Verify ordinary widget counts, API offsets and confirmation flows.

See the [Epic 4 scope and safeguards](../spec.md#scope-and-safeguards).

## Resolution

Changed the incremental fixture first. A normal petition exercises the signed /ref_shown event with a code from PetitionSigning::addRefCode. The integration that emitted it automatically is gone. The retained scenario also submitted a real widget form and verified the host page in last_ref. Both CSV histories remained closed after the display event while mail export reopened. Removed kind 13, its labels, alternate landing URLs, iframe, channel and counter task including cron. Ticket 09 removed the five openeci fields and both landing2_url fields. Browser counts, verification and an API offset of seven passed.
