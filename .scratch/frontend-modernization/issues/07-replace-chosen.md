# 07: Replace Chosen in administration forms

**What to build:** Let organizers find, select and clear options without Chosen.

**Blocked by:** 06: Modernize dashboard and pledge jQuery usage

**Status:** ready-for-agent

- [x] Inventory enhanced and deliberately plain selects. Prefer native controls and preserve required selection, search and clearing behavior without interfering with Select2 fields.
- [ ] Exercise existing and dynamically added fields using keyboard and pointer. Verify validation, saved values and reopening a form with a previous selection.
- [ ] Remove unused Chosen scripts, styles, sprites and package references once callers are migrated. Compare form layout before and after.
- [x] Compare direct and transitive counts with the previous build, including separately supplied inputs in the review. Prefer native features or small local code. Justify retained or new dependencies by adoption, maintenance, provenance, transitive cost, audit results and license. Preserve notices.

## Comments

[Native controls and keyboard check](../../../docs/frontend-build.md#07--native-selects). Dynamic contact form coverage and a direct comparison of the open selection control remain outstanding.
