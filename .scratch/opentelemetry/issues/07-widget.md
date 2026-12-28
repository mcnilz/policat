# 07: Connect same-origin widget AJAX to PHP

**What to build:** Follow a synthetic widget submission from the browser into server processing without changing the embed contract. Follow the [epic constraints](../spec.md#implementation-decisions).

**Blocked by:** [04: Measure signing and confirmation outcomes](04-request-signals.md)

**Status:** ready-for-agent

- [ ] Demonstrate correlation for an admitted same-origin AJAX call in the current widget, including an embed on a separate host. Show the browser timing and the associated server trace. Document gaps if browser spans require disproportionate work.
- [ ] Test disabled and denied collection, forged headers, cross-origin destinations and redirects. Send no context to the embedding page or third parties. No public collector, client sampling authority or expanded CORS permissions.
- [ ] Compare two visitors on cold and shared cache hits. Verify no private identifiers in reusable HTML, scripts or cached headers, unchanged cacheability and working submission when browser instrumentation fails.
