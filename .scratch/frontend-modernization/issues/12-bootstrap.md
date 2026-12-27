# 12: Modernize Bootstrap and review positioning libraries

**What to build:** Keep navigation, forms and interactive controls usable across both frontend layouts while reducing supporting libraries.

**Blocked by:** 06: Modernize dashboard and pledge jQuery usage

**Status:** ready-for-agent

- [x] Map Bootstrap versions, custom styles and actual Popper and Tether callers. Modernize Bootstrap and assess each helper in separate changes, removing unused inputs.
- [ ] Exercise menus, dialogs and applicable positioning controls with keyboard and pointer at desktop and mobile widths. Check focus, dismissal and positioning.
- [x] Compare public, dashboard and pledge screenshots and verify generated CSS and script references after each change. Preserve the separate embed appearance.
- [x] Compare direct and transitive counts with the previous build, including separately supplied inputs in the review. Prefer native features or small local code. Justify retained or new dependencies by adoption, maintenance, provenance, transitive cost, audit results and license. Preserve notices.

## Comments

[Bootstrap, positioning and Playwright evidence](../../../docs/frontend-build.md#12--bootstrap-and-positioning). Verify tooltip placement separately. Bootstrap 4 remains unsupported.
