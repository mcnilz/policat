# Epic 5 · Frontend Modernization

**Status:** ready-for-agent

**Blocked by:** None. L5, T2 and L8 are complete.

## Problem Statement

Self-hosters need to rebuild PoliCAT without trusting a large, opaque chain of npm packages. Even a build-only package can change what supporters run in their browsers. The current build depends on an obsolete native Sass binding and several sources outside the registry. A working dashboard alone gives operators little assurance that embedded signing forms still work on another site.

Organizers cannot reliably tell which privacy label supporters will see. A German widget can show English consent text. Operators also lack a setup warning for missing site content, central sharing controls and an optional support destination.

## Solution

Keep the familiar publishing and signing experience. Give operators a reproducible build with fewer dependencies and a reviewable account of what remains. Show organizers the effective privacy label before publication. Let administrators choose the sharing channels available to actions and offer a support link alongside internal contact.

## User Stories

1. As a self-hoster, I want to build from a clean checkout in isolation, so that I need no historical workstation setup.
2. As a maintainer, I want to see direct and transitive dependencies separately, so that I can identify which choices introduce the most third-party code.
3. As a reviewer, I want build tools and downloaded binaries included in the review, so that hidden inputs receive the same scrutiny as browser scripts.
4. As a maintainer, I want small tasks to use platform features or straightforward project code, so that I can inspect and maintain them locally.
5. As a maintainer, I want evidence of adoption and maintenance for retained libraries, so that I can judge the cost of relying on them.
6. As a builder, I want unexpected input changes to stop the build, so that a changed download cannot silently enter a release.
7. As a builder, I want repeatable outputs, so that I can distinguish intentional changes from build variation.
8. As a distributor, I want licenses and notices preserved, so that I can redistribute the resulting assets responsibly.
9. As a contributor, I want upgrades isolated by dependency, so that I can trace and revert a regression.
10. As an organizer, I want editors, selectors and previews to keep working, so that I can create and translate an action.
11. As a widget owner, I want the generated snippet to work on a separate site, so that visitors can participate without an administration session.
12. As a supporter, I want a readable, correctly sized form, so that I can reach every control and see validation feedback.
13. As a supporter, I want signing, confirmation and counter feedback to keep working, so that I can see the outcome of my participation.
14. As a pledge contact, I want the response page to load its controls, so that I can respond to a pledge.
15. As an organizer, I want to see what leaving the privacy label blank means, so that I can decide whether to override it.
16. As a widget owner, I want the preview to identify an inherited action label, so that I know where to edit it.
17. As a German-speaking supporter, I want the standard privacy label in German, so that I understand the consent request.
18. As an organizer, I want to see when English will be used, so that I can supply missing wording before publishing.
19. As an administrator, I want setup to identify missing English site texts, so that I can complete pages such as Terms.
20. As an administrator, I want to enable sharing channels centrally, so that I can apply site policy across actions.
21. As an organizer, I want to choose any subset of available channels, including none, so that I can tailor sharing to each action.
22. As a supporter, I want sharing to start only when I choose it, so that viewing a form does not contact a sharing provider.
23. As a widget owner, I want donation and embed controls to remain independent, so that disabling sharing preserves those options.
24. As an operator, I want to add or remove a support link, so that I can direct visitors to my own help service.
25. As a visitor, I want internal contact to remain available, so that I can request help without using an external service.
26. As an administrator, I want contact requests to keep creating internal tickets, so that my team can handle them as before.
27. As a maintainer, I want to target only current stable browser releases, so that I can use modern browser features and drop obsolete compatibility code.

## Implementation Decisions

- Support only the latest stable version of each supported browser on desktop and mobile. Apply this moving baseline to administration, public pages and embeds. Prefer native capabilities and remove polyfills, workarounds and dependencies used solely by older versions after checking callers.

- Inventory the supported asset build and other build entry points before editing. Map each input to its consumers in administration, public pages, pledge contact and the widget. Include Less, Sass, minification, copying, fonts, images, maps, plugins, Git archives and native binaries. Identify unused inputs by tracing callers and generated output.
- Minimize third-party code across both tooling and browser delivery. First consider removal, platform capabilities and existing project code. Prefer widely adopted, maintained libraries with no transitive dependencies. When the trade-off is close, implement the small, well-understood behavior locally. Keep specialist work such as compiling Sass with an established tool.
- Compare direct and transitive package counts before and after each change using the same counting method. Track separately fetched and bundled components too. Record purpose, adoption evidence, maintenance, provenance, install-time execution, audit findings, license and alternatives for dependency decisions. Explain exceptions and residual risks. Moving the same code outside npm alone does not count as a reduction.
- Replace Node Sass and its ABI-specific binary with Dart Sass in a focused change. Evaluate a verified standalone distribution before adding npm packages. Compare Bootstrap CSS, precision, asset references and source maps. Remove napa and its install hook separately. Trace highlightTextarea and elastic and retain their required behavior. Reconcile the older build entry points with the isolated build.
- Retain Grunt where practical. Assess its plugins and dependency cost against simple local build steps. Document the decision before replacing any orchestration. Move off the Node 12 build image if Node remains necessary. Keep toolchain changes distinct from browser upgrades.
- Pin tool images and inputs, preserve reproducible locks and verify downloads before use. Keep dependency lifecycle scripts disabled and compilation offline. Preserve audit checks and third-party notices. Document clean builds and updates without requiring access to the host home directory.
- Update, replace or remove one browser library at a time. Trace both jQuery entry points separately. Signing uses 1.10.2 and the dashboard and pledge entry point named 3.1 actually serves 3.4.1. Check Bootstrap, Chosen, Select2 and dependent editors against their real callers. Preserve generated embed, form submission, resizing and versioned URL behavior.
- Resolve privacy labels consistently in administration and public rendering. Prefer widget text, then the action translation, then the standard widget-language label, then English for a missing translation. Add the German catalog entry. Show the effective wording and source when blank, including the language and any English fallback. Preserve the linked portion and privacy destination. Flag missing essential English site content during setup, including Terms title and body.
- Restrict central settings to administrators and action choices to authorized organizers. Render only the intersection of enabled and selected channels. Preserve existing sharing defaults for unconfigured actions and distinguish an explicit empty selection. Cover Facebook, WhatsApp, Twitter and email, respecting existing device rules and localized content. Apply central changes to previously configured actions through normal cache refresh. Keep donation and embed controls independent.
- Offer an optional validated support URL in backend settings. Show the link in both frontend layouts only when configured. Keep internal contact and ticket creation available in either state. Send no identity attributes and load no external scripts.

## Testing Decisions

Extend the existing isolated browser journeys as the primary test boundary. Assert what operators, organizers and visitors can observe. Avoid coupling checks to task names, plugin internals or DOM structure. Use synthetic data, the local mail sink and the existing network guard. Keep screenshots local.

- [x] Record the browser versions and test date. For acceptance, exercise desktop and mobile viewport journeys in Playwright Chromium, Firefox and WebKit. Report gaps in branded browser and device coverage explicitly.
- [x] Compare two independent clean builds of the same revision by relative path and digest, including maps. Verify that a mismatched input fails before use. Record dependency reductions, justified exceptions, audits, licenses and retained notices.
- [x] Capture the [localized publishing baseline](../../docs/localization.md) before changes. Compare matching administration and English and German widget screenshots after each relevant change at fixed viewport and locale. Explain intentional differences. Check wrapping, accents, controls, counter placement and frame height.
- [x] Extend the [browser smoke check](../../docs/local-development.md) through editing, translation, widget creation and a fresh anonymous session on the separate host using the generated snippet. Check dashboard, pledge and widget assets for errors or empty responses. Exercise invalid submission, signing, mail confirmation and counter refresh without manual cache clearing.
- [x] Compare preview, rendered label and link for blank, inherited and overridden text in both languages. Exercise a missing translation separately and verify the English fallback indicator. Verify setup warnings appear for incomplete English Terms and clear after completion.
- [x] Extend the [retained workflows](../../docs/local-integrations.md) with two actions using different selections, one shared channel, central disablement after both embeds have loaded, and an explicit empty selection. Verify refreshed embeds, link destinations, independent controls and denied unauthorized changes without contacting providers.
- [x] Exercise both layouts with support unset, configured and cleared. Reject invalid destinations. Submit internal contact in both configured and unconfigured states and verify one assigned ticket per request. Fail on unexpected external requests throughout.

## Out of Scope

A frontend rewrite, visual redesign, blanket npm ban, new sharing providers, live chat, changes to consent or verification rules, database tuning and deployment are outside A1. Keep the separate security, performance and operational work in Epics 6–8.

## Further Notes

The [modernization plan](../../docs/modernization-plan.md#epic-checklist) defines A1. Use the [asset baseline](../../docs/local-development.md#asset-baseline), [dependency inventory](../../docs/dependencies.md#assets) and [original localization finding](../characterization-tests/issues/08-capture-localized-administration-and-widget-workflows.md#comments) as starting evidence. Record the actual baseline again before implementation. Publish sanitized results and remaining risks with the corresponding tickets.

## Resolution

All 17 tickets are complete. [Ticket 17](issues/17-verify-frontend.md#resolution) records the agreed Playwright acceptance. The [build and workflow evidence](../../docs/frontend-build.md) covers reproducible assets, publishing, bilingual consent and signing, sharing and support. [Epic 7 issue 01](../database-performance/issues/01-diagnose-signing-http-500.md) tracks intermittent HTTP 500 responses under load independently.
