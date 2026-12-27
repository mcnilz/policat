# 11: Simplify color selection across administration and widgets

**What to build:** Let organizers choose and retain colors while avoiding unnecessary picker code on public forms.

**Blocked by:** 05: Modernize jQuery usage in embedded widgets, 06: Modernize dashboard and pledge jQuery usage

**Status:** ready-for-agent

- [x] Trace actual picker use in administration, counter generation and the widget bundle. Prefer native controls and remove unused initialization and bundled code.
- [x] Change a color, verify the preview, save and reopen it. Preserve supported color formats, defaults and validation.
- [x] Verify the resulting public appearance and anonymous signing on the separate host without script errors or missing picker assets.
- [x] Compare direct and transitive counts with the previous build, including separately supplied inputs in the review. Prefer native features or small local code. Justify retained or new dependencies by adoption, maintenance, provenance, transitive cost, audit results and license. Preserve notices.

## Resolution

[Native picker and public color comparison](../../../docs/frontend-build.md#11--native-colors).
