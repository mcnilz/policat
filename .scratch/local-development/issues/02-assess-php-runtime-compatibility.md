# 02: Assess PHP runtime compatibility

**What to build:** A maintainer can choose a local runtime from reproducible container trials without depending on the development stack.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Run a disposable trial with patched PHP 8.5, Composer 2 and the FriendsOfSymfony1 Symfony, Doctrine and SwiftMailer packages. Record exact versions, extensions, solver conflicts, platform checks and audit results without bypassing checks.
- [ ] Compare a bounded attempt with the historical PHP 7.2 lockfile. Stop at unavailable private infrastructure or extensive repairs and record the stopping point.
- [ ] Report administration, widget and CLI boot separately for both trials, distinguishing dependency failures from missing configuration or database state. Use synthetic settings and isolate runtime traffic.
- [ ] Record the recommended baseline, reproducible commands and minimal changes for ticket 05. Prefer PHP 8.5 and document any temporary fallback and remaining Epic 3 work.
