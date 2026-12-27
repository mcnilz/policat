# 08: Replace Select2 in searchable fields

**What to build:** Let organizers find and order multiple values without depending on Select2.

**Blocked by:** 06: Modernize dashboard and pledge jQuery usage

**Status:** ready-for-agent

- [x] Trace static options, dynamic searches and sortable multiple selections. Preserve existing request contracts and access restrictions.
- [ ] Search for synthetic options, handle no matches, add and remove choices, reorder where supported and verify the saved result after reopening. Check keyboard operation and dynamic form initialization.
- [x] Remove Select2 and its unused scripts, styles and images. Confirm ordinary selects still work and the updated forms fit at mobile widths.
- [x] Compare direct and transitive counts with the previous build, including separately supplied inputs in the review. Prefer native features or small local code. Justify retained or new dependencies by adoption, maintenance, provenance, transitive cost, audit results and license. Preserve notices.

## Comments

[Search, order and mobile verification](../../../docs/frontend-build.md#08--ordered-pledge-columns). The pledge-columns scenario passed. Verify the dynamically opened pledge item color selector separately.
