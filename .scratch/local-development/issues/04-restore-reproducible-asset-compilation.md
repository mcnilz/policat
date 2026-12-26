# 04: Restore reproducible asset compilation

**What to build:** A contributor can build the existing administration and widget assets from PowerShell without installing Node.js on the host.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Document one containerized build with pinned tools and inputs, including Git, archive and napa dependencies. Preserve Grunt where practical and record unavailable inputs and replacements.
- [ ] Two builds from independent clean states produce matching runtime JS, CSS and other required assets. Provide a repeatable comparison and report discrepancies.
- [ ] Check the generated files against the references for the dashboard, signing form and retained pledge screens. Preserve the separate jQuery entry points.
- [ ] Building requires no personal home mount or provider credentials and leaves the Git working tree clean.
