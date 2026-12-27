# 01: Remove Facebook page tabs

**What to build:** Retire the Facebook canvas and tab installation while keeping independent sharing links and ordinary embeds.

**Blocked by:** None

**Status:** ready-for-agent

- [ ] Trace the Facebook module, routes, SDK references, page mappings, settings and installation controls. Remove the tab-specific paths and record any remaining schema cleanup for ticket 09.
- [ ] Check that retired URLs have no handler even behind the local proxy. Render an ordinary embed and verify sharing controls without contacting Facebook.

See the [Epic 4 scope and safeguards](../spec.md#scope-and-safeguards).
