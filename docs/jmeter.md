# Local JMeter signing check

See the [Epic 7 baseline](performance-baseline.md) for paired runs and measurement boundaries.

Use the [characterization prerequisites](characterization.md) and PowerShell 7 from the repository root.

```powershell
./characterize.ps1 -Scenario jmeter
```

The command opts into one supporter and one thread on a disposable installation. Only scenarios named `jmeter` or prefixed with `jmeter-` add JMeter 5.5 and Java 17 to their run-specific browser image. The build needs network access on a cache miss. The internal runtime network has no published ports. The browser creates an English petition with required verification and closes the organizer session before sampling.

The [local plan](../test/characterization/jmeter/plan.cjs) adapts the request sequence from `test/stresstest/signing-workflow.jmx`. Leave the historical plan and its static widget list offline. The runner generates a disposable `widgets.csv` using the created widget. Expect both stress controllers to return 404. JMeter retrieves the widget script, extracts the loopback signing route for that widget, loads the form and submits it. A valid response must omit the stress-only `extra.code`. The user-facing `errors.extra.code` has a different purpose. A read-only check must find one pending signing.

The real queue worker delivers to Mailpit. The runner selects exactly one message matching recipient and subject. Node previews the local link and passes the validation path, review cookie and approval to JMeter for the explicit POST. Redirects are disabled. After the fourth successful JMeter sample the database must show zero pending, one counted and one verified signing.

## PHP request CPU

The measured profiles report worker CPU in microseconds per operation group. The [test installer](../test/characterization/jmeter/install.php) brackets the telemetry shutdown handler with process-local user and system CPU readings. The application interval starts in the project configuration and includes telemetry setup and client hooks. The shutdown interval ends at the start of the independent request logger and can include other intervening callbacks. Compare against collection off. Totals exclude later cleanup, CLI work and requests outside the logger. Use container CPU for the overall comparison. Divide by the actual request counts when comparing competing traffic.

## Reusing the batches

See the [signing failure investigation](signing-failures.md) for redacted diagnostics, the controlled rollback and the file-cache comparison. Keep these fault checks separate from throughput measurements.

Call `submit(rows, threads, report)` and `confirm(rows, threads, report)` from [workflow.cjs](../test/characterization/jmeter/workflow.cjs). Pass synthetic rows with `widget`, `email` under `example.test` and optional `fields` keyed by form field name. Run the worker separately and pass only recipients with a unique matching confirmation to the second batch. Each batch allows 1–16 threads and 1–1000 rows without recycling, with a 120-second process timeout. The Java heap runs from 64 to 256 MiB. The process also uses native memory.

Each call starts a separate JVM and returns successful HTTP sample start times and durations in milliseconds by operation. A failed sample fails the check. Startup, assertion execution, worker invocation and mailbox polling add time outside the HTTP sample durations. This check establishes the workflow only. Use separate runs for performance measurements.

Inputs stay in a private temporary directory inside the disposable container. Results contain only timestamps, elapsed times, operation labels, HTTP status, success and a numeric row index for [measurement](signing-measurements.md). JMeter logging goes to the null device. The runner deletes the directory on exit and reports only fixed descriptions and counts. Keep raw inputs and results private.
