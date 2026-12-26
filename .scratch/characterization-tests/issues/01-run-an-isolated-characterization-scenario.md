# 01: Run an isolated characterization scenario

**What to build:** A contributor can repeat the existing signing and confirmation journey on disposable local data without disturbing an active development installation.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Provide a documented PowerShell command that provisions isolated Compose resources, synthetic fixtures and unique credentials. Resolve campaign, action and widget IDs at runtime.
- [ ] Exercise the ordinary widget in a fresh browser session, run the real queue worker, follow the matching Mailpit link and reconcile pending and verified counts with read-only database checks. Keep the Epic 1 smoke test independently usable.
- [ ] Run twice from equivalent starting states and force one failure. Verify cleanup on success and failure leaves unrelated resources and saved work intact. Block external traffic and keep live providers disabled.
- [ ] Report revision, starting state, actor, action, agreed expectations and observations separately. Demonstrate a safe failure report without credentials, contact terms, request bodies, cookies or sensitive URLs. Keep raw artifacts local.
- [ ] Document how to record suspected defects and unresolved decisions with a minimal reproducer. Require a maintainer decision before treating disputed behavior as an invariant. Keep functional checks independent of load tests.
