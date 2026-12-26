# 11: Provide a safe development lifecycle

**What to build:** A developer can inspect, restart and explicitly reset this local installation without losing work accidentally or affecting other projects.

**Blocked by:** [06: Initialize a fresh database and administrator](06-initialize-a-fresh-database-and-administrator.md)

**Status:** ready-for-agent

- [x] Document PowerShell commands for status, safe logs, cache clearing, shutdown, restart and project-only reset. Show how to diagnose an unavailable service.
- [x] Run cache clearing and a stop/start cycle. Verify a synthetic change and the administrator credential survive.
- [x] Require an explicit destructive reset action. Verify it reinitializes only this project's disposable state and leaves unrelated resources intact using a separate test resource.
- [x] Repeat the lifecycle and verify the working tree stays clean and command output omits secrets, signing codes and personal data.

## Resolution

After cache clearing and stop/start the saved signing and administrator password survived. Reset without confirmation failed safely. Confirmed reset on a separate project restored zero signings while the original database volume survived with its records. Health history and test reports were free of request content. See [local checks](../../../docs/local-development.md).
