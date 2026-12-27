# 08: Capture localized administration and widget workflows

**What to build:** An organizer can reproduce the publishing journey and compare the public experience in different languages.

**Blocked by:** [01: Run an isolated characterization scenario](01-run-an-isolated-characterization-scenario.md)

**Status:** ready-for-agent

- [x] Automate login, campaign and action creation, publication of at least two active translations and creation of widgets using those translations.
- [x] Render each generated embed on a separate local origin in an isolated visitor session. Verify language, translated content, form controls, assets and counters without dashboard cookies.
- [x] Capture comparable local screenshots of key administration and public states with fixed viewport, locale and stable synthetic content. Document how to reproduce and review them.
- [x] Fail on unexpected external requests or missing required assets. Keep screenshots and sensitive browser artifacts out of shared reports.

## Comments

Possible localization gap observed during review at 6c405e7. Run the scenario below without editing the optional privacy link text and inspect the German widget. The privacy acceptance label stays in English. The fallback in `signSuccess.php` introduced with configurable text in e3f635b has no matching German message in the widget catalog. Leave the desired fallback open for maintainer review. The check requires a visible privacy control and does not freeze its English label.

Maintainer clarification after Epic 3. Use the [widget language for the default label](../../../docs/localization.md#widget-defaults-and-site-setup), falling back to English only when a translation is missing. Commit e3f635b added custom labels to an existing English default. The missing German translation remains work for Epic 4.

## Resolution

Run `./characterize.ps1 -Scenario localization` as described in [localized publishing](../../../docs/localization.md). On fresh schema 250 at 6c405e7 with the final direct asset checks, the synthetic organizer published two active translations. Separate anonymous visitors saw English and German petition text, signing controls and zero participants on the host origin. Required assets returned successful nonempty responses. No external requests were detected. The three ignored PNGs matched the earlier successful run based on 371753b byte for byte.
