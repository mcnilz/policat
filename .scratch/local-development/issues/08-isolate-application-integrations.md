# 08: Isolate application integrations

**What to build:** A developer can run PoliCAT locally without provider credentials, external delivery, payment requests or third-party tracking.

**Blocked by:** [03: Review external integrations](03-review-external-integrations.md), [05: Bootstrap PoliCAT and its CLI](05-bootstrap-policat-and-its-cli.md)

**Status:** ready-for-agent

- [x] Apply the integration decisions individually. Remove obsolete callers and configuration with each scoped removal and check retained behavior. Document larger deferred removals and keep those integrations disabled locally.
- [x] Use controlled substitutes to verify the application and scheduled tasks cannot send real mail, initiate payments or contact live providers. Verify the local mail transport remains usable.
- [x] Check retained templates and scripts for automatic third-party requests. Document the browser network check to run on the rendered embed in ticket 09.
- [x] Verify missing provider settings do not prevent application or CLI startup. Inspect diagnostics for credentials, personal data and tokens.

## Resolution

Removed profiler injection and legacy job services from local Compose. Left optional production modules outside the local graph. Tested denied payment, registration, mail export, inbound callback and stress URLs, blocked outbound routing, no-config export and OpenECI jobs, and a real Swift spool flush to Mailpit. No provider settings required. Health history contains service identifiers and exit codes only. See [integration decisions](../../../docs/local-integrations.md). See [local checks](../../../docs/local-development.md).
