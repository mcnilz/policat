# 05: Prepare campaign exports without a single action

**What to build:** Let campaign data owners download their subscribers across actions without selecting a single action or receiving another owner’s addresses.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Reproduce the campaign preparation failure independently using an authorized subscriber request on strict MySQL. Produce matching header and row widths without assuming an action is present.
- [ ] Require successful campaign subscriber downloads through browser and direct retrieval. Verify three owned subscribers for North and two for South by identity and multiplicity, including eligible counted unverified opt-ins and excluding pending records.
- [ ] Reject cross-account processing and retrieval without disclosing rows or changing state. Preserve action-specific referral fields and existing paging.
- [ ] Apply the same campaign preparation rules to participant files. Verify both modes together in ticket 07 once participant creation works.
