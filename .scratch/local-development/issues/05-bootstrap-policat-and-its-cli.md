# 05: Bootstrap PoliCAT and its CLI

**What to build:** A developer can start both Symfony applications and run maintenance commands using the selected container runtime before loading fixtures.

**Blocked by:** [01: Start an isolated development environment](01-start-an-isolated-development-environment.md), [02: Assess PHP runtime compatibility](02-assess-php-runtime-compatibility.md)

**Status:** ready-for-agent

- [x] Install the selected dependencies reproducibly and verify the lockfile and platform requirements. Record compatibility fixes and remaining warnings.
- [x] Generate unique local secrets and configuration outside Git. A repeated start preserves them. No personal paths, shared passwords or external credentials are required.
- [x] Smoke-test ordinary administration and widget requests through Nginx and PHP-FPM. Demonstrate both reach their application boundary without bootstrap errors. Separate any expected empty-database response from a boot failure.
- [x] Verify plugin loading, localized culture data, cache initialization, CLI task discovery and cache clearing. Keep stress controllers out of the normal workflow.

## Resolution

Installed the local lock with platform checks and audit. Repeated start preserved the application seed. Both requests reached Doctrine. Empty database failures were missing store on /login and widget on /api/js/widget/1. Verified frontend context, English country data, signings24 discovery, SQL generation and cache clearing. Fixed E_STRICT output, framework locale lookup and cache manager option visibility. Doctrine SQLite callbacks, nullable parameters, casts and null offsets still emit PHP 8.5 deprecations.
