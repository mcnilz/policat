# 01: Install PHP 8.5 from one shared lockfile

**What to build:** Give contributors a single reproducible Composer 2 installation for administration, widgets and CLI tasks on patched PHP 8.5.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [x] Promote the tested FriendsOfSymfony1 stack and vendor layout. Retire duplicated trial inputs, update build contexts, framework asset references and setup instructions, and identify the historical comparator by revision.
- [x] From a clean checkout build without cache, validate metadata and install the project lock without rewriting it. Explain any version changes with reproduced compatibility or audit findings. Keep mechanical promotion separate from behavior fixes.
- [x] Check actual CLI and FPM extensions, Composer platform requirements and the dependency audit. Keep failures visible and record advisories separately from deprecations.
- [x] Demonstrate an administration login page, a rendered widget and CLI task discovery with the same dependencies. Check callers of omitted payment and profiling packages and keep external integrations disabled.

## Resolution

`eca9065` promoted the exact trial manifest and lock. The clean build at `a141685` installed 19 packages on PHP 8.5.14, preserved the lock and passed the platform check and audit. CLI and FPM extension checks, task discovery, Guard login and widget rendering passed. See the [installation evidence and integration boundaries](../../../docs/php-modernization.md#reproduce-the-installation).
