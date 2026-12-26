# 13: Restore the JMeter signing workflow

**What to build:** A contributor can complete and verify a single synthetic signing through JMeter before applying load.

**Blocked by:** [01: Run an isolated characterization scenario](01-run-an-isolated-characterization-scenario.md)

**Status:** ready-for-agent

- [x] Provide a separate opt-in command for a bounded local run. Adapt the historical scenario and widget list to generated local identifiers and reject external destinations.
- [x] Retrieve the widget script, discover the signing page, load it and submit through ordinary HTTP routes. Check pending state in storage before confirmation.
- [x] Process queued mail, correlate the synthetic recipient in Mailpit, follow only the message link and verify the resulting counted and verified state against the database.
- [x] Assert that ordinary responses omit stress-only confirmation data and stress entry points remain inaccessible. Keep payloads, codes and sensitive URLs out of samples and reports.

## Resolution

Implemented in 6c2fcf3. See the [JMeter workflow](../../../docs/jmeter.md) for reproduction and batch limits.

Ran `./characterize.ps1 -Scenario jmeter` against the application at dce6b01 with a fresh schema, required verification and one synthetic supporter. Both stress controllers returned 404. The widget script, discovered signing page, ordinary submission without a stress code and confirmation each yielded one successful HTTP 200 sample. Read-only pending/counted/verified totals moved from 0/0/0 to 1/0/0 and then 0/1/1 after the real worker and matching Mailpit link. Both result files passed the five-column check excluding URLs and payloads.

Separate isolated loopback probes rejected an external signing destination before loading the page and rejected a synthetic stress code in the submission response. A two-thread probe produced three successful requests per operation for three synthetic input rows. These probes test the generator only. Load measurements remain in tickets 14 and 15.
