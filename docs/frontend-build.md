# Frontend build evidence

## Rebuilding the current assets

Use the [local build procedure](local-development.md#asset-baseline) in a clean checkout. The numbered sections below record intermediate revisions, including files that are no longer part of the build.

The final lock contains 7 direct and 19 transitive entries, counting optional packages and excluding the root. The baseline had 19 direct and 527 transitive entries. Removing Grunt and the legacy Sass installation accounts for most of the reduction. No separate browser archives remain. The SHA-256 pinned Linux amd64 Dart Sass distribution remains a build-only input. Offline compilation follows registry installation and verified compiler extraction.

Two no-cache builds in new output directories matched by relative path and SHA-256 for all 43 files including 20 maps. For a negative control copy the Dockerfile and matching ignore file to a temporary pair under .local, replace only the 64 hexadecimal digits before sass.tar.gz with zeros and build from the repository root. The checksum failed before extraction. On 2026-12-27 npm audit --ignore-scripts reported zero findings, down from 63. This does not cover the separate compiler, test tools or manually maintained code.

The build preserves library headers and emits js/dist/THIRD-PARTY-NOTICES.txt for Bootstrap, both independent jQuery versions and Popper. Popper 1 provides its attribution in the JS header and shares the MIT terms. The two vendor maps referenced by Bootstrap and Popper ship beside their scripts. The remaining direct tools are Less (Apache-2.0), clean-css and UglifyJS (MIT). Retain the existing font and image notices. Bootstrap 4 and Popper 1 remain maintenance risks.

### Operator checks

- In Admin → Store → Sharing select the site channels. The Widgets tab of action settings allows any subset. An absent configuration defaults to all channels. Saving no channels is an explicit choice. The existing placement setting, donation and embed controls are independent. New widget loads pick up changes when the outer script refreshes (60 seconds). The frame version includes the effective selection. Run the sharing scenario without clearing caches.
- Admin → Store → Support accepts an optional HTTP or HTTPS destination without credentials. The plain link suppresses the referrer and sends no identity parameters. The support and support-dashboard scenarios check both layouts, including the internal ticket recipient. Only the isolated second scenario changes the Contact view to the unused dashboard layout.
- See [localization](localization.md) for privacy label precedence, missing content warnings and separate-origin captures. Use the same locale and viewport when comparing runs.

### Combined checks on 2026-12-27

The Playwright runs used Chromium 161.0.8219.4, Firefox 162.0.1 and WebKit 27.2 on Linux. All three passed localization, navigation and English signing through sink confirmation and the refreshed public count. Navigation and embedded forms used 1280 and 390 CSS pixels. No Android emulator or device was launched. Stable branded Chrome, Edge, Firefox and Safari on desktop and Chrome Android and Safari iOS were not independently verified. These engine results do not establish device support.

For comparison with the original 1280 × 960 en-US captures, the local Chromium 159.0.8154.58 translation list, pledge and English embed were byte-identical. German consent now displays the translated sentence. Capture before opening the policy to avoid comparing hover states. Editor controls, select filters and color pickers have intentional native styling. The local screenshots stay outside Git.

The extended local Chromium run also confirmed the German signing through Mailpit and public counter refresh. The isolated characterization runs covered colors, pledge-columns, pledge-response, privacy-labels, site-content, sharing, both support views and retained workflows. Access, search, exports, increments, verification, retries, maintenance, concurrency, waves and withdrawal passed their existing expectations. These include known findings tracked for Epic 6. The ownership helper runs as part of the access and export checks. It is not a standalone scenario.

Earlier runs included concurrent container startup failures, a missing standalone Popper license file, an obsolete cached sharing selection, a contact editor error and an absent logo request. Reruns used disposable stacks, the packaged Popper header, versioned frame URLs and the corrected forms. Tests use synthetic data, loopback origins and the local mail sink.

The JMeter smoke check and one cold and one warm [mixed burst](matched-measurements.md) completed without errors. Each burst made 19 submissions and 18 confirmations during search and export. The cold run overlapped both background workloads for 18 submissions and 18 confirmations, the warm run for 19 and 14. No cache version advances were observed. One burst per state cannot establish a capacity or regression threshold.

| Mixed burst | Script / frame mean SQL reads | Submit / confirm mean SQL reads | Submit / confirm p95 ms | Linux CPU | Generator peak MiB |
|---|---|---|---|---|---|
| Cold | 1.58 / 2.47 | 8.79 / 5.67 | 183 / 63 | 22.57% | 516 |
| Warm | 0 / 0 | 8.79 / 5.72 | 189 / 73 | 23.97% | 522 |

The first standalone bursts without search or export failed. In the cold run, one of 17 attempted confirmations returned HTTP 500 and one planned confirmation was skipped. The database retained one pending signing and 18 verified including the setup control. In the warm run, two of 14 attempted submissions returned HTTP 500. The database retained 12 pending signings and the verified control. Other characterization stacks were running at the same time. The earlier baseline also records a failed confirmation. There is no evidence that these failures share a cause.

## 01 · Baseline at d7eb92b, 2026-12-27

Use the [two-build procedure](local-development.md#asset-baseline). Both no-cache Linux amd64 builds produced identical relative paths and SHA-256 values for 92 files including 24 maps. For a negative control, copy the asset Dockerfile **and its matching .dockerignore** to a temporary pair under .local, assign hash to 64 zeros immediately after the archive loop's do and build with the same context. SHA-256 rejected the first archive before mkdir, extraction or compilation.

Count physical lock entries recursively through dependencies in the v1 lock, including optional and nested copies, excluding the root. Subtract declared direct entries to count transitives. The baseline has 19 direct and 527 transitive entries. Two direct entries are supplied outside npm in Docker, so the registry portion is 17 + 527. Four archives total and one native binding are fetched separately. Count these even when an npm wrapper disappears. npm audit --ignore-scripts reported 19 moderate, 32 high and 12 critical findings. Affected direct names were grunt, grunt-cli, jquery, napa, node-sass, select2 and showdown. This does not cover external archives, binaries or the image.

### Inputs and callers

The supported path is dev.ps1 assets or characterize.ps1 → docker/local/assets.Dockerfile → npm ci --ignore-scripts → offline Gruntfile.js. The root build-assets and npm wrappers bypass this policy with a home mount and mutable install. Do not use them. The browser test image separately installs Chromium and playwright-core 1.56.1, with an unpinned Node 22 Alpine base and system packages. It does not produce release assets.

Registry metadata from registry.npmjs.org and api.npmjs.org/downloads/point/last-week on the date above. Weekly downloads across versions indicate adoption, not safety. Year refers to publication of the latest tag, not support for the locked version. All listed registry packages declared MIT except where noted.

| Locked inputs | Weekly downloads / latest year, in order | Output and decision |
| --- | --- | --- |
| grunt 1.0.4, grunt-cli 1.3.2 | 1.11M/2026, 1.06M/2024 | Task graph and command dispatch. Compare with a local Node script. |
| grunt-contrib-uglify 3.4.0, grunt-contrib-cssmin 2.2.1 | 465k/2022, 285k/2023 | JS bundles and CSS with maps. Evaluate direct minifiers. |
| grunt-contrib-less 1.4.1, grunt-contrib-copy 1.0.0 | 122k/2021, 396k/2016 | Dashboard, print, widget variables, themes and custom styles with maps. Use Less directly and filesystem copies for sprites and scripts. |
| grunt-exec 1.0.1, node-sass 4.12.0 | 56k/2017, 960k/2023 | Bootstrap Sass with custom secondary color. Retired LibSass binding pinned by SHA-256 for Node 12 ABI 72. Replace with standalone Dart Sass. |
| napa 3.0.0 | 10k/2017 | Install hook already bypassed in Docker. Remove. |
| bootstrap 4.3.1, popper.js 1.15.0, tether 1.4.7 | 6.62M/2026, 4.81M/2020, 356k/2025 | Dashboard and pledge view configs load all three. Check dropdowns and tooltips before removing apparently redundant Tether. |
| jquery 3.4.1 | 13.29M/2026 | Copied as jquery-3.1.min.js for both views. The signing frame loads the distinct archive version 1.10.2. |
| chosen-js 1.8.7, select2 3.5.1 | 77k/2018, 752k/2026 | Administration selectors, PNG/GIF sprites and CSS. Select2 license missing from registry metadata, verify source notices. Replace separately. |
| jscolor-picker 2.0.4 | 727/2017 | GPL-3.0. Standalone and bundled into policat_widget.js. Check native color controls before redistribution. |
| showdown 1.9.0 | 1.23M/2022 | BSD-3-Clause. Markdown preview in dashboard.js alongside markItUp. Check server rendering as alternative. |

At the baseline, docker/local/inputs.txt pins codeload bytes before extraction. It covers jQuery 1.10.2, markItUp at 77b48ada (editor JS, preview HTML, skins and PNGs), elastic 1.6.11 (bundled before dashboard.js for resizing) and highlightTextarea 2.0 (separate JS and CSS for placeholders). The latter two are additional to the lock. Investigate unused editor sets and skins. No independent adoption or maintenance evidence for those plugins. Preserve source headers and verify archive license files before redistribution. Hash checks do not prove authorship. The build copies selected files without a complete notice bundle. Keep FontAwesome, OpenSans, Roboto and images_static with their notices outside dist. The outer embed and signer list use separate project scripts.

### Browser control

Run [localization](localization.md) with Chromium 159.0.8154.58, en-US, 1280 × 960. The translations page showed two active translations. The anonymous pledge test route returned 200 (preview only). Both fresh separate-origin embeds showed localized body, country, button and zero count. German blank consent displayed English. Keep the four local captures for comparisons. This single desktop engine does not establish mobile or cross-browser support.

## 02 · Standalone Dart Sass

Use [Dart Sass 1.93.3](https://github.com/sass/dart-sass/releases/tag/1.93.3) for Linux x64. Check the release asset digest against GitHub release metadata before updating the Dockerfile. MIT, with the bundled runtime and notices retained in the extracted build tool. One verified archive replaces one native binding. No npm compiler tree or lifecycle execution. The sass npm package had 39.3M weekly downloads on the baseline date, an adoption proxy for the compiler, not this binary. The project has published 2.x. This transitional 1.x pin supports the old Bootstrap source. Review import and arithmetic deprecations before upgrading. The npm audit excludes the standalone distribution.

18 direct + 470 transitive, four existing browser archives plus the compiler. Audit reported 19 moderate, 26 high and 12 critical. Two clean builds matched all 92 files. Only Bootstrap expanded and minified CSS and their maps changed from baseline. Expanded length went from 175049 to 179999 characters and minified from 141513 to 146680. Grid widths such as 8.333333% now have ten decimal places. All 14 URL references in each output matched prior values. Relative source lists changed from 88 and 79 entries to 77 each with the new compiler. All four PNGs matched byte for byte in the same Chromium journey, including the pledge preview. No browser library changed.

## 03 · Editor archives without napa

17 direct + 372 transitive. Removing the install hook and unused fetcher drops 99 entries with no new dependency. Keep the four digest-checked browser archives and standalone compiler. The first archive rejected by the negative control in 01 was highlightTextarea. elastic and highlightTextarea still run in the browser, so removing the fetcher does not resolve their maintenance or notice gaps. Audit now reports 16 moderate, 24 high and 10 critical findings.

Two no-cache builds matched all 92 files. The four captures were unchanged. The localization journey also expanded a long German body, displayed the confirmation placeholder separately from surrounding text and reopened both saved fields. Repeat after changing either editor plugin.

## 04 · Build decision

Grunt and grunt-cli schedule five sequential tasks with no watch or incremental mode. Replace grunt-exec with Node child_process and grunt-contrib-copy with fs. Use the same specialist engines directly for grunt-contrib-less, grunt-contrib-cssmin and grunt-contrib-uglify. This avoids task discovery and plugin dependency trees. Retain source maps and license comments. Less 4.9.1 (Apache-2.0, September 2026), clean-css 5.3.3 (MIT, November 2023) and uglify-js 3.19.3 (BSD-2-Clause, August 2024) had 12M, 21M and 56M weekly npm downloads respectively. The older minifiers warrant ongoing audit and output comparison. Avoid adding another platform binary for minification.

Use the [local build procedure](local-development.md#asset-baseline). For updates change one exact version in package.json, regenerate the v3 lock with npm install --package-lock-only --ignore-scripts in an isolated Node 24 workspace, review resolved URLs and integrity fields and run npm audit --ignore-scripts. For non-registry updates check the upstream tag or commit, notices and SHA-256 before editing the compiler pin. Repeat the negative control and compare both output trees and local captures. Never install on the host via a home-mounted container.

Count v3 packages by nonempty installation path, subtracting declared direct entries as before. The 79 entries comprise 11 direct and 68 transitive, plus four browser archives and the compiler. Two archive dependencies previously represented in the v1 lock remain external. All browser versions stayed fixed. All registry entries have integrity values. Audit returned six moderate, two high and one critical finding across jquery, select2, showdown, cross-spawn, execa, mem, os-locale, yargs and yargs-parser. These remain release risks.

The negative control stopped at the first archive. Two clean builds matched all 92 files including maps. An intermediate CleanCSS configuration rewrote sprite URLs to node_modules and failed the browser network guard. Keep rebase disabled, supply the Sass map explicitly and resolve map sources relative to dist. The corrected build preserved sprite paths and matched the four baseline screenshots.

## 05 · Signing frame

The signing template preloads and loads jquery-widget.min.js in the frame only. The outer host still uses project JavaScript. Drop the jQuery 1.10.2 archive. Pin the MIT registry release 4.1.0 (November 2026, adoption in 01) under a separate name while the dashboard depends on Bootstrap 4 and its older plugins. No transitive dependencies. Replacing the complete event, form and AJAX surface with native APIs here would combine the runtime change with a widget rewrite.

12 direct + 68 transitive, three browser archives and one compiler. Registry integrity replaces one archive hash. Audit remains six moderate, two high and one critical. The two runtimes remain independent. The four captures were byte-identical. The localized journey checks both widths in Chromium. The signing journey checks empty submission feedback after the CSS transition, host isolation and an open form across a campaign rename.

## 06 · Dashboard and pledge

Replace the misleading 3.1 filename (3.4.1 bytes) with jquery-dashboard.min.js. Both active views load jQuery 3.7.1 before Tether, Popper, Bootstrap and frontend.js. This MIT registry pin has no transitive dependencies. Bootstrap 4 requires jQuery below 4. Treat the 2023 release as transitional until Bootstrap and dependent plugins are replaced. Adoption figures in 01 cover the project across versions. Leave the widget on its own 4.1.0 entry point. Counts remain 12 direct + 68 transitive plus three archives and the compiler. Audit dropped to five moderate, two high and one critical.

Run localization and pledge-response through characterize.ps1. The first opens and saves the translated action, reopens it and checks the main text preview. All four PNGs matched. The second uses a temporary synthetic contact to submit Yes and verifies the persisted pledge after reloading. The active layout is bootstrap4. The dashboard.php template has no configured route, so the legacy layout was not exercised. Recheck if it becomes reachable.

## 07 · Native selects

Account, country, action, campaign, widget, dashboard, product, target and tax pages requested Chosen. Keep native controls and add a local substring filter for lists with at least ten options. Enter selects the first match, Escape clears the filter and the native empty option clears a selection. The translation status, new widget language and widget follow controls stay plain. Keep Select2 fields separate. Dynamic contact forms and dependent lists use DOM updates.

Removing Chosen, its sprites and styles leaves 11 direct + 68 transitive, three browser archives and the compiler. Audit remains five moderate, two high and one critical. No replacement package. The localized workflow selects Deutsch by keyboard and reopens the saved translation. Native dropdowns intentionally replace the old styled dropdowns.

## 08 · Ordered pledge columns

The only sortable caller provides an authorized list of target column labels in the action form. No remote Select2 search caller was found. Keep the comma-separated field, two-column limit and existing server-side access checks. Search locally and use native buttons to add, move and remove values. Dynamic pledge item editors use a native color list with the existing sprite. No Select2 scripts, styles, images or sortable adapter remain.

10 direct + 68 transitive plus three archives and the compiler. Audit dropped to four moderate, two high and one critical. The pledge-columns scenario searches synthetic metadata, checks no results and Enter, removes and reorders values and reopens the form at 390px. Initial checks exposed the required sort field, an early read before editor initialization and two failed image requests for empty pledge image names. Skip empty previews while preserving upload inputs.

## 09 · Textareas

First replace elastic with CSS field-sizing on the existing expanding controls. Keep the minimum size and native resize controls. The Chromium localization check grew and shrank a translated editor and checked the caret after inserting a newline and typing. No npm change (10 direct + 68 transitive), two editor archives plus the compiler. Engines without field-sizing retain manual resizing.

Then remove highlightTextarea. Use the existing help text as the allowlist. Mirror text and marks without parsing HTML, follow the native field scroll and recompute geometry on resize. The template retained accents, literal tags and an unknown placeholder while only the recognized keyword was marked. No npm changes, only markItUp and the compiler are still acquired outside npm.

## 10 · Markdown

Replace markItUp first with a local toolbar using textarea selection ranges, native buttons and menus populated from the existing link, block and media metadata. Preview uses a lazy sandboxed frame with scripting disabled. Eager opaque frames produced browser SecurityErrors. The lazy same-origin sandbox passed selection formatting, numbered lists, reopening and preview in localization. No browser archives remain. Counts stay at 10 direct + 68 transitive plus the standalone compiler.

Then remove Showdown and use the application's existing sanitized Markdown renderer via an authenticated, read-only POST with a private no-store JSON response. Only open previews send draft text to the local application. Cancel outdated requests and debounce input. This avoids shipping a second Markdown parser. The preview intentionally excludes external resources and is not a mail delivery or provider test.

9 direct + 19 transitive and one compiler. npm reported zero known vulnerabilities after dropping the 50-entry Showdown subtree. This says nothing about the standalone compiler, the image or server dependencies. Localization passed including preview, stored text and script error assertions. For the current negative control replace the compiler SHA-256 with zeros in a temporary Dockerfile copy paired with its ignore file. The historical archive manifest is available at 22393ca.

## 11 · Native colors

Use native color fields for the action, widget, public customization form and counter generator. Preserve the hash-prefixed six-digit contract and server validators. The distinct six-digit pledge text inputs have no hash and remain text fields. No picker script is required by the signing frame. Removing the GPL-3.0 jscolor package and both compiled copies leaves 8 direct + 19 transitive plus the compiler.

The colors scenario saved and reopened the action swatch. Changing the action alone did not override the existing widget's individual design. Saving the widget override produced the expected RGB value in the anonymous signing frame. Signing passed through verification and counter refresh.

## 12 · Bootstrap and positioning

Both active view configurations loaded Tether before Popper. There were no Tether calls. Bootstrap 4 dropdowns, tooltips and popovers require Popper. Remove Tether alone. Localization passed with identical captures. 7 direct + 19 transitive plus the standalone compiler.

Retain Popper 1.16.1 for Bootstrap 4 positioning. The MIT package is deprecated but has no transitive dependencies. The locked version change preserved counts and the Chromium localization journey. npm audit reported no known findings.

Upgrade the Bootstrap 4 Sass and scripts together to 4.6.2. This retains the current jQuery 3 plugin contracts, collapse and modal attributes and custom secondary color. The 4.x branch remains unsupported and requires follow-up. No package count change, npm audit clean. The local Chromium localization PNGs still match the baseline. Playwright Chromium 161.0.8219.4 passed login dialog focus, Escape, keyboard reopening and pointer dismissal at 1280 and 390px.

### Playwright comparison

Use ./characterize.ps1 -Scenario localization -Engine chromium, firefox or webkit. The optional image is pinned to the Playwright 1.66.1 distribution. The default local engine remains available for baseline comparisons and is required by the Alpine JMeter image. Test tools are separate from the application lock. On 2026-12-27 Firefox 162.0.1 and WebKit 27.2 passed localization after the Popper upgrade. Repeat on the combined revision. The intended coverage is desktop Chrome, Edge, Firefox and Safari plus Chrome Android and Safari iOS. Use Playwright engines and narrow viewports without a device emulator. These are engine checks, not measurements on branded mobile browsers.

Both standalone retries passed when run sequentially after the browser checks. Each completed 19 submissions and 18 confirmations with zero errors. The earlier HTTP 500 responses remain unexplained. Keep this failure mode in the operational readiness investigation.
