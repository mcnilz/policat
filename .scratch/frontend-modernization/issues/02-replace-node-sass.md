# 02: Replace Node Sass with Dart Sass

**What to build:** Build Bootstrap styles without an ABI-specific Node Sass binding while preserving the appearance of public and administration pages.

**Blocked by:** 01: Establish the asset and dependency baseline

**Status:** ready-for-agent

- [ ] Evaluate a pinned, integrity-checked standalone Dart Sass release first. Remove Node Sass, its binary download and obsolete configuration without changing napa.
- [ ] Compile offline and compare expanded and minified CSS, numeric precision, asset references and source maps. Explain intentional differences.
- [ ] Repeat the clean build and compare dashboard, public and pledge screenshots against the baseline. Verify referenced styles load successfully.
- [ ] Compare direct and transitive counts with the previous build, including separately supplied inputs in the review. Prefer native features or small local code. Justify retained or new dependencies by adoption, maintenance, provenance, transitive cost, audit results and license. Preserve notices.
