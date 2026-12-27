# 09: Simplify resizing and placeholder highlighting

**What to build:** Keep long messages readable and template placeholders visible with minimal third-party code.

**Blocked by:** 03: Remove napa from asset installation, 06: Modernize dashboard and pledge jQuery usage

**Status:** ready-for-agent

- [x] Evaluate native resizing behavior and small local highlighting logic. Change elastic and highlightTextarea separately, removing unused downloads and styles after checking callers.
- [x] Type, paste and delete multiline content in plain and editor-backed fields. Verify growth and shrinkage, caret position and alignment after wrapping and scrolling.
- [x] Highlight only recognized placeholders. Save and reopen text containing accents, placeholders and literal markup and verify the exact stored wording.
- [x] Compare direct and transitive counts with the previous build, including separately supplied inputs in the review. Prefer native features or small local code. Justify retained or new dependencies by adoption, maintenance, provenance, transitive cost, audit results and license. Preserve notices.

## Resolution

The localization scenario exercised typing, multiline clipboard paste and deletion on the plain email field and Markdown editor. Heights, caret, wrapped mirror height, scrolling and exact saved templates matched.
