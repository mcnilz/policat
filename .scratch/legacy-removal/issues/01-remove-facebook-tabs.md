# 01: Remove Facebook page tabs

**What to build:** Retire the Facebook canvas and tab installation while keeping independent sharing links and ordinary embeds.

**Blocked by:** None

**Status:** ready-for-agent

- [x] Trace the Facebook module, routes, SDK references, page mappings, settings and installation controls. Remove the tab-specific paths and record any remaining schema cleanup for ticket 09.
- [x] Check that retired URLs have no handler even behind the local proxy. Render an ordinary embed and verify sharing controls without contacting Facebook.

See the [Epic 4 scope and safeguards](../spec.md#scope-and-safeguards).

## Resolution

Removed the widget module, layout, routes, rewrite rules and both configuration examples. No separate installation control or locked SDK remained. Ticket 09 removed FacebookTab and the two mappings. The Symfony routing probe returned default/error404 in both apps for /fb_canvas, /fb_tab and /facebook/tab. The retained scenario rendered the independent Facebook link in the ordinary cross-origin embed without an outbound request.
