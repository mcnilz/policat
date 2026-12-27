# 17: Verify the modernized frontend end to end

**What to build:** Give maintainers evidence that the combined changes reduce dependency exposure while preserving publishing and participation.

**Blocked by:** 07: Replace Chosen in administration forms, 08: Replace Select2 in searchable fields, 09: Simplify resizing and placeholder highlighting, 10: Modernize Markdown editing and preview, 11: Simplify color selection across administration and widgets, 12: Modernize Bootstrap and review positioning libraries, 13: Localize and preview the privacy label, 14: Flag missing English site content during setup, 15: Configure sharing channels centrally and per action, 16: Offer an optional support link

**Status:** ready-for-agent

- [x] Compare two independent clean builds by relative path and digest including maps. Verify bad input rejection, offline compilation and the documented clean installation workflow.
- [x] Compare direct and transitive counts against ticket 01 using the same method. Account for separately fetched and bundled code, explain reductions and exceptions, and review audit findings, licenses, notices and remaining risks.
- [x] Record the test date and Playwright engine versions for desktop and mobile viewport checks. Identify untested combinations explicitly. Keep screenshots local and explain visual differences against the baseline.
- [x] Run isolated setup, publishing, editing, pledge response, sharing and support journeys together. Verify bilingual previews and anonymous separate-origin embeds through validation, signing, sink confirmation and counter refresh. Fail on missing assets or unexpected external requests.
- [x] Publish sanitized evidence and outstanding gaps. Leave epic closure to a separate review of all outcomes.

## Comments

[Combined build and browser evidence](../../../docs/frontend-build.md). Playwright was accepted for this run with no Android emulation. Chromium, Firefox and WebKit covered the two viewport widths. Actual stable desktop products and mobile device versions remain unverified. Keep epic closure separate.

## Resolution

The maintainer accepted Playwright as sufficient for sign-off. On 2026-12-27 Chromium 161.0.8219.4, Firefox 162.0.1 and WebKit 27.2 passed the browser journeys, including navigation and embed checks at 1280 and 390 CSS pixels. The [combined results](../../../docs/frontend-build.md#combined-checks-on-2026-12-27) distinguish engine coverage from branded browsers and devices. The intermittent load-test failures are tracked in [Epic 7 issue 01](../../database-performance/issues/01-diagnose-signing-http-500.md).
