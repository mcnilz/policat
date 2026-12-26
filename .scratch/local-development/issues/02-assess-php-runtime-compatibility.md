# 02: Assess PHP runtime compatibility

**What to build:** A maintainer can choose a local runtime from reproducible container trials without depending on the development stack.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [x] Run a disposable trial with patched PHP 8.5, Composer 2 and the FriendsOfSymfony1 Symfony, Doctrine and SwiftMailer packages. Record exact versions, extensions, solver conflicts, platform checks and audit results without bypassing checks.
- [x] Compare a bounded attempt with the historical PHP 7.2 lockfile. Stop at unavailable private infrastructure or extensive repairs and record the stopping point.
- [x] Report administration, widget and CLI boot separately for both trials, distinguishing dependency failures from missing configuration or database state. Use synthetic settings and isolate runtime traffic.
- [x] Record the recommended baseline, reproducible commands and minimal changes for ticket 05. Prefer PHP 8.5 and document any temporary fallback and remaining Epic 3 work.

## Resolution

Compared isolated CLI and both application entry points. Historical audit blocked installation. PHP 8.5 passed resolution, platform checks and audit. Both web boots identified the same settings parser blocker. See [local checks](../../../docs/local-development.md).
