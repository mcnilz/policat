# 03: Remove napa from asset installation

**What to build:** Allow a clean build to supply the existing text editor features without running an installation hook.

**Blocked by:** 01: Establish the asset and dependency baseline

**Status:** ready-for-agent

- [x] Remove napa, its install hook and obsolete lock entries from all supported build paths. Keep the Sass change independent.
- [x] Verify the origins and digests of elastic and highlightTextarea before extraction. Reject a mismatched archive and keep install scripts disabled.
- [x] Rebuild offline after input acquisition. Edit a translated action and a message template, verify resizing and placeholder highlighting, then save and reopen the text.
- [x] Compare direct and transitive counts with the previous build, including separately supplied inputs in the review. Prefer native features or small local code. Justify retained or new dependencies by adoption, maintenance, provenance, transitive cost, audit results and license. Preserve notices.

## Resolution

[Dependency delta, archive controls and editor journey](../../../docs/frontend-build.md#03--editor-archives-without-napa).
