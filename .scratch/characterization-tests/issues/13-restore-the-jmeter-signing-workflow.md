# 13: Restore the JMeter signing workflow

**What to build:** A contributor can complete and verify a single synthetic signing through JMeter before applying load.

**Blocked by:** [01: Run an isolated characterization scenario](01-run-an-isolated-characterization-scenario.md)

**Status:** ready-for-agent

- [ ] Provide a separate opt-in command for a bounded local run. Adapt the historical scenario and widget list to generated local identifiers and reject external destinations.
- [ ] Retrieve the widget script, discover the signing page, load it and submit through ordinary HTTP routes. Check pending state in storage before confirmation.
- [ ] Process queued mail, correlate the synthetic recipient in Mailpit, follow only the message link and verify the resulting counted and verified state against the database.
- [ ] Assert that ordinary responses omit stress-only confirmation data and stress entry points remain inaccessible. Keep payloads, codes and sensitive URLs out of samples and reports.
