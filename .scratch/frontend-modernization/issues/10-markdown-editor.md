# 10: Modernize Markdown editing and preview

**What to build:** Let organizers format translated content and review it before publishing.

**Blocked by:** 06: Modernize dashboard and pledge jQuery usage

**Status:** ready-for-agent

- [x] Evaluate markItUp and Showdown separately. Change one at a time and verify the editing workflow after each decision. Remove obsolete sources and assets where unused.
- [x] Exercise selection-based formatting, headings, lists, links and template placeholders in existing and dynamically opened editors. Verify save and reopen preserve the source.
- [x] Compare preview and published output for representative English and German content. Preserve existing markup restrictions and verify resizing and highlighting still work.
- [x] Compare direct and transitive counts with the previous build, including separately supplied inputs in the review. Prefer native features or small local code. Justify retained or new dependencies by adoption, maintenance, provenance, transitive cost, audit results and license. Preserve notices.

## Resolution

Localization tested formatting, link prompts, numbered lists, headings, bilingual published text and source round trips. A late fragment using the real confirmation field and AJAX initializer verified idempotence, selection and insertion of the validation placeholder.
