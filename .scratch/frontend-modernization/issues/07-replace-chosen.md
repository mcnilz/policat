# 07: Replace Chosen in administration forms

**What to build:** Let organizers find, select and clear options without Chosen.

**Blocked by:** 06: Modernize dashboard and pledge jQuery usage

**Status:** ready-for-agent

- [x] Inventory enhanced and deliberately plain selects. Prefer native controls and preserve required selection, search and clearing behavior without interfering with Select2 fields.
- [x] Exercise existing and dynamically added fields using keyboard and pointer. Verify validation, saved values and reopening a form with a previous selection.
- [x] Remove unused Chosen scripts, styles, sprites and package references once callers are migrated. Compare form layout before and after.
- [x] Compare direct and transitive counts with the previous build, including separately supplied inputs in the review. Prefer native features or small local code. Justify retained or new dependencies by adoption, maintenance, provenance, transitive cost, audit results and license. Preserve notices.

## Resolution

The localization and pledge-columns scenarios cover native keyboard selection, clearing, contact validation, persistence and a dynamically inserted country filter. The new contact originally returned HTTP 500 because FormatterRadio called get_class on HTML. Open controls now use the browser dropdown and a separate search field instead of a styled overlay. The active translation list is unchanged.
