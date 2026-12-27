# 01: Establish the asset and dependency baseline

**What to build:** Give maintainers a repeatable comparison for build inputs, generated assets and visible behavior before changing the frontend.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [x] Map build entry points, direct and transitive packages, plugins, scripts, archives, native binaries and bundled assets to their consumers. Identify unused candidates and distinguish the two jQuery versions from their filenames.
- [x] Record the counting method, versions, provenance, adoption, maintenance, integrity checks, licenses, notices and audit results. Document gaps and risks for inputs outside npm too.
- [x] Compare relative paths and digests including maps from two isolated clean builds. Demonstrate rejection of a deliberately mismatched input before use.
- [x] Capture comparable local screenshots of administration, pledge contact and anonymous English and German embeds on a separate origin. Record browser versions, test date, viewport, locale and baseline findings, including the known German label gap. Keep captures local.

## Resolution

[Build inventory, audit, negative control and browser evidence](../../../docs/frontend-build.md). Four local captures retained for comparison.
