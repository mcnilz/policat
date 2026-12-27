# 05: Prepare campaign exports without a single action

**What to build:** Let campaign data owners download their subscribers across actions without selecting a single action or receiving another owner’s addresses.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [x] Reproduce the campaign preparation failure independently using an authorized subscriber request on strict MySQL. Produce matching header and row widths without assuming an action is present.
- [x] Require successful campaign subscriber downloads through browser and direct retrieval. Verify three owned subscribers for North and two for South by identity and multiplicity, including counted unverified opt-ins and excluding pending records. This historical expectation includes a [confirmed bug](../../../docs/export-characterization.md#subscriber-export-rule).
- [x] Reject cross-account processing and retrieval without disclosing rows or changing state. Preserve action-specific referral fields and existing paging.
- [x] Apply the same campaign preparation rules to participant files. Verify both modes together in ticket 07 once participant creation works.

## Resolution

Two authorized campaign subscriber requests created downloads on the original strict stack and failed during preparation. `a141685` conditions the OpenECI referral column and row value on an associated action. On strict MySQL, both campaign modes passed the CSV shape, scope and retrieval checks. North had 14 participants and three owned subscribers. South had three participants and two owned subscribers. See the [campaign and referral results](../../../docs/php-modernization.md#reproduce-the-functional-checks).
