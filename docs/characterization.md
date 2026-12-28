# Functional characterization

Use the [Epic 7 baseline](performance-baseline.md) for paired load comparisons and the [integrated verification](performance-checks.md#integrated-verification) for the broader functional suite. The [Epic 2 baseline](characterization-baseline.md) preserves the original scenario commands and observed defects.

Use the [local development prerequisites](local-development.md) with Compose 2.24.4 or newer for the override tags. From the repository root in PowerShell 7 run

```powershell
./characterize.ps1
./characterize.ps1 -Scenario signing
./characterize.ps1 -ForceFailure
```

The first two commands run the same journey independently. Compare the printed revision and observations, allowing up to 90 seconds for the public counter to refresh. The last command deliberately interrupts the first database check after creating the widget. Expect exit code 1 and `Characterization failed during forced failure.` Load tests are separate.

Each run builds its own assets, PHP and Chromium images, generates credentials and initializes a new schema with synthetic fixtures. Build inputs may require network access. Runtime services use only an internal network without published ports. Chromium shares the gateway namespace, uses separate organizer and supporter contexts and follows the confirmation link from the matching Mailpit message. The local provider restrictions remain in effect. The worker runs on demand. The runner removes its browser, Compose project and volume, private image tags and temporary files under `.local/policat-ct-*` on completion or failure. Docker build caches and shared base images persist. After a hard interruption inspect the specific run before removing any leftovers. Never reset the development installation to repeat a check.

## Adding a scenario

Place a CommonJS module in `test/characterization/<scenario>.cjs` and select it with `-Scenario <scenario>`. Follow `signing.cjs` for the injected browser helpers. Use sequential `await job('counts', { petition, widget })` style calls for PHP checks or fixtures. Each call runs the corresponding PHP file with a fresh application bootstrap, PDO connection `$db` and decoded `$params`. Return JSON-compatible values. Keep observations read-only. Report only fixed descriptions and safe aggregates through `report`. Keep raw artifacts local and never print identifiers, contact terms, request data, cookies, links, passwords or codes.

## Recording a discrepancy

Under the relevant ticket's Comments record the revision, scenario command, starting fixtures, actor and shortest action sequence. Separate agreed expectations, actual observations and source or history evidence. Flag suspected defects, privacy concerns and unresolved decisions explicitly. Include safe counts only. Ask the maintainer to decide disputed behavior and record the decision beside the finding before enforcing it as an invariant.
