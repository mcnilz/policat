# 07: Connect same-origin widget AJAX to PHP

**What to build:** Follow a synthetic widget submission from the browser into server processing without changing the embed contract. Follow the [epic constraints](../spec.md#implementation-decisions).

**Blocked by:** [04: Measure signing and confirmation outcomes](04-request-signals.md)

**Status:** ready-for-agent

- [x] Demonstrate correlation for an admitted same-origin AJAX call in the current widget, including an embed on a separate host. Show the browser timing and the associated server trace. Document gaps if browser spans require disproportionate work.
- [x] Test disabled and denied collection, forged headers, cross-origin destinations and redirects. Send no context to the embedding page or third parties. No public collector, client sampling authority or expanded CORS permissions.
- [x] Compare two visitors on cold and shared cache hits. Verify no private identifiers in reusable HTML, scripts or cached headers, unchanged cacheability and working submission when browser instrumentation fails.

## Resolution

Review follow-up. Both iframe documents and their headers passed the identifier checks. A second form POST per visitor was intercepted before PHP and redirected to the embedding origin. The normal browser policy blocked cross-origin requests. A test-only browser context with CSP bypassed followed the redirect as a GET with no telemetry headers. Both real AJAX intervals (186.9 and 147.1 ms) matched their respective server spans, with two accepted submissions and two enqueues. The test rejects extra spans or missing intervals.

Run `./characterize.ps1 telemetry-widget -Telemetry probe` and repeat with zero and off. Two Chromium contexts embedded the unchanged widget on localhost with its iframe on 127.0.0.1. Script cache MISS then HIT, public cache headers, accepted submissions, no added context or CORS. Even a throwing performance accessor in the second iframe left submission intact. The optional native build matched exactly one local submit span start to each Playwright request interval (148.3 and 110.0 ms). The disabled and zero controls succeeded without any browser dependency. Cross-origin requests and a controlled redirect carried no trace headers. The loopback test replays forged context.

This is time correlation in a serialized synthetic test on the same clock. A real shared origin may see ambiguous overlaps. No browser span or distributed continuation is claimed. Emitting identifiers into the iframe or adding a browser exporter would increase exposure and change the embed contract. Neither is needed for this check.
