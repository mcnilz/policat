# 03: Review external integrations

**What to build:** A maintainer can decide which integrations to remove, disable or simulate so local development needs no provider accounts.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Inventory Facebook, PayPal and billing, OpenECI, mailing providers, incoming APIs, reCAPTCHA, profiling and external browser scripts. Record additional dependencies discovered.
- [ ] Trace entry points, callers, jobs, credentials by purpose, stored data and package dependencies for each integration without contacting providers or recording secrets.
- [ ] Record the decision and rationale for each integration, its impact on the core petition workflow and a local verification method for ticket 08.
- [ ] Identify any removal requiring separate work and describe its boundaries. Preserve shared functionality used by retained workflows.
