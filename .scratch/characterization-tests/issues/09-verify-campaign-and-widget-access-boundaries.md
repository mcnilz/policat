# 09: Verify campaign and widget access boundaries

**What to build:** A campaign administrator can verify who may view, search, prepare and retrieve participant and subscriber data.

**Blocked by:** [01: Run an isolated characterization scenario](01-run-an-isolated-characterization-scenario.md)

**Status:** ready-for-agent

- [ ] Create two campaigns, separate widget owners, a campaign administrator, a limited member and an unrelated account. Define expected permissions for each actor and resource before running checks.
- [ ] Use independent sessions to exercise allowed and denied listing, search, export preparation and file retrieval through the interface and ordinary direct requests.
- [ ] Check access across campaigns, actions and widget ownership boundaries, including a file prepared by another actor. Verify denied requests disclose no records and create no unauthorized side effects.
- [ ] Report any disclosure or unauthorized mutation as a defect. Provide reusable synthetic ownership and access cases for search and export checks.
