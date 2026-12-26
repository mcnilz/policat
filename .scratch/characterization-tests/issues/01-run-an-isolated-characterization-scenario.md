# 01: Run an isolated characterization scenario

**What to build:** A contributor can repeat the existing signing and confirmation journey on disposable local data without disturbing an active development installation.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [x] Provide a documented PowerShell command that provisions isolated Compose resources, synthetic fixtures and unique credentials. Resolve campaign, action and widget IDs at runtime.
- [x] Exercise the ordinary widget in a fresh browser session, run the real queue worker, follow the matching Mailpit link and reconcile pending and verified counts with read-only database checks. Keep the Epic 1 smoke test independently usable.
- [x] Run twice from equivalent starting states and force one failure. Verify cleanup on success and failure leaves unrelated resources and saved work intact. Block external traffic and keep live providers disabled.
- [x] Report revision, starting state, actor, action, agreed expectations and observations separately. Demonstrate a safe failure report without credentials, contact terms, request bodies, cookies or sensitive URLs. Keep raw artifacts local.
- [x] Document how to record suspected defects and unresolved decisions with a minimal reproducer. Require a maintainer decision before treating disputed behavior as an invariant. Keep functional checks independent of load tests.

## Resolution

Implemented in 748ef00. See [functional characterization](../../../docs/characterization.md) for reproduction and discrepancy handling.

Two overlapping runs of `./characterize.ps1` against the application at c92b775 passed. Fresh schema 250, synthetic organizer, required verification and one supporter produced the same read-only pending/counted/verified totals in each run. They moved from 0/0/0 to 1/0/0 after submission and 0/1/1 after worker delivery and confirmation from Mailpit. Administration agreed and the public count advanced from zero to one.

The parallel `-ForceFailure` check exited 1 with `Characterization failed during forced failure.` The successful run continued. Inspected the internal network, gateway routes and ports during execution. There was no default route or published port. After cleanup no run containers, volumes, networks, private image tags or temporary directories remained. The five existing stopped development containers retained their identities and the development database volume remained present. The development stack was left stopped.
