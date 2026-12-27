# 10: Modernize Markdown editing and preview

**What to build:** Let organizers format translated content and review it before publishing.

**Blocked by:** 06: Modernize dashboard and pledge jQuery usage

**Status:** ready-for-agent

- [x] Evaluate markItUp and Showdown separately. Change one at a time and verify the editing workflow after each decision. Remove obsolete sources and assets where unused.
- [ ] Exercise selection-based formatting, headings, lists, links and template placeholders in existing and dynamically opened editors. Verify save and reopen preserve the source.
- [ ] Compare preview and published output for representative English and German content. Preserve existing markup restrictions and verify resizing and highlighting still work.
- [x] Compare direct and transitive counts with the previous build, including separately supplied inputs in the review. Prefer native features or small local code. Justify retained or new dependencies by adoption, maintenance, provenance, transitive cost, audit results and license. Preserve notices.

## Comments

[Separate toolbar and preview changes](../../../docs/frontend-build.md#10--markdown). Heading, link, dynamic editor and bilingual preview comparisons remain.
