# 12: Verify a clean checkout end to end

**What to build:** A new contributor can reproduce the complete local workflow from a clean checkout using the documented commands and automated smoke tests.

**Blocked by:** [07: Verify schema and database lifecycle](07-verify-schema-and-database-lifecycle.md), [10: Process signing confirmation through local mail](10-process-signing-confirmation-through-local-mail.md), [11: Provide a safe development lifecycle](11-provide-a-safe-development-lifecycle.md)

**Status:** ready-for-agent

- [x] Run from a fresh checkout with Git, PowerShell 7 and Docker Desktop. Document prerequisites, setup, dependency checks, asset build, initialization, readiness, test commands, troubleshooting and shutdown.
- [x] Run the automated developer and browser smoke tests through creation, embedding, signing and confirmation via the local mailbox. Include CLI mail processing and cache clearing.
- [x] Verify restart preserves work. Reset explicitly and repeat the workflow successfully. Check isolation, unrelated resources, redacted reports and a clean Git working tree.
- [x] Record tested versions, integration decisions, runtime comparison, database and asset checks, limitations and evidence for each epic acceptance criterion. Report any unmet criterion before closing the epic.

## Resolution

Tested a fresh Git clone with the proposed source files applied and no generated state. Fixed a credential parsing failure discovered with random Base64 input by generating hex secrets. Asset build, startup, initialization, smoke, browser, queue, cache clearing, restart, explicit reset and a second smoke and browser run passed. Git status including untracked files stayed identical to the input patch. The temporary project was removed and the original installation restarted with its records intact. See [local checks](../../../docs/local-development.md).
