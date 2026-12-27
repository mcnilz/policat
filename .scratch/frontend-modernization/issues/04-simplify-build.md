# 04: Simplify and secure the asset build

**What to build:** Give self-hosters a documented clean build with fewer trusted tools and no dependency on the Node 12 image.

**Blocked by:** 02: Replace Node Sass with Dart Sass, 03: Remove napa from asset installation

**Status:** ready-for-agent

- [x] Compare Grunt and each plugin with existing platform capabilities and small local steps. Record the decision, remove unnecessary tools and preserve required Less, Sass, minification, copying and map output.
- [x] Use a pinned supported runtime if Node remains. Reconcile older entry points with the isolated build. Require no host home mount, install scripts or network during compilation.
- [x] Verify locked or digest-checked inputs including Git and archive sources. Demonstrate failure on a changed input and compare two independent clean output manifests.
- [x] Document setup and updates. Load dashboard, pledge and separate-origin widget assets successfully and compare screenshots before changing browser libraries.
- [x] Compare direct and transitive counts with the previous build, including separately supplied inputs in the review. Prefer native features or small local code. Justify retained or new dependencies by adoption, maintenance, provenance, transitive cost, audit results and license. Preserve notices.

## Resolution

[Build decision, update workflow and comparisons](../../../docs/frontend-build.md#04--build-decision).
