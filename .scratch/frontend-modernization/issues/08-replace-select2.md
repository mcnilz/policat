# 08: Replace Select2 in searchable fields

**What to build:** Let organizers find and order multiple values without depending on Select2.

**Blocked by:** 06: Modernize dashboard and pledge jQuery usage

**Status:** ready-for-agent

- [x] Trace static options, dynamic searches and sortable multiple selections. Preserve existing request contracts and access restrictions.
- [x] Search for synthetic options, handle no matches, add and remove choices, reorder where supported and verify the saved result after reopening. Check keyboard operation and dynamic form initialization.
- [x] Remove Select2 and its unused scripts, styles and images. Confirm ordinary selects still work and the updated forms fit at mobile widths.
- [x] Compare direct and transitive counts with the previous build, including separately supplied inputs in the review. Prefer native features or small local code. Justify retained or new dependencies by adoption, maintenance, provenance, transitive cost, audit results and license. Preserve notices.

## Resolution

The pledge-columns scenario exercises no matches, keyboard and pointer, ordering, persistence at mobile width and a dynamically inserted pledge editor. The saved third color reopened as Color 3.
