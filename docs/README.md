# PoliCAT documentation

Start with the [quick start](../README.md#quick-start) to run PoliCAT locally or the [modernization plan](modernization-plan.md) to see which work is underway.

## Local development

- [Local development](local-development.md) covers Docker setup, local services, a browser walkthrough and troubleshooting.
- [Scheduled tasks](scheduled-tasks.md) lists the cron schedule, explains each job and shows how to run individual tasks locally.
- [Frontend build](frontend-build.md) explains how to rebuild the frontend assets and check the results.
- [Local integrations](local-integrations.md) lists external services and explains which were removed, disabled or replaced for local use.
- [OpenTelemetry](telemetry.md) shows how to collect and verify telemetry in a disposable local environment.
- [Telemetry measurements](telemetry-measurements.md) compares signing costs with collection disabled, enabled and unavailable.

## Architecture and modernization

- [Modernization plan](modernization-plan.md) tracks the epics, work packages and decisions still open for review.
- [Architecture](architecture.md) maps the applications, shared components and data flows in the March 2020 snapshot.
- [Signing, privacy and delivery](security.md) traces sensitive data through signing, storage and email delivery and identifies security checks still needed.
- [Dependency assessment](dependencies.md) records the dependencies and setup constraints of the historical checkout.
- [PHP 8.5 and export verification](php-modernization.md) documents the runtime upgrade, CSV fixes and export checks on strict MySQL.

## Functional tests

- [Functional characterization](characterization.md) explains how to prepare and run isolated scenarios with synthetic data.
- [Characterization baseline](characterization-baseline.md) lists scenario commands and the defects observed at revision `bf26aff`.

### Publishing and signing

- [Localized publishing and embeds](localization.md) covers widget defaults, translations and embedded forms.
- [Targeted actions and waves](waves.md) describes how recipient selection and delivery vary by action type.
- [Signing and verification](verification.md) checks how verification settings and subscription choices affect signing and public counts.
- [Retrying a signing](retries.md) follows repeated submissions by one supporter, including a later opt-in.
- [Overlapping submissions and confirmations](concurrency.md) checks what happens when two requests for the same signing overlap.
- [Pending signing maintenance](maintenance-characterization.md) follows stale signings through retries, maintenance and verification.
- [Unsubscribe and delete a signing](withdrawal.md) covers changes to public counts, export access and queued mail after withdrawal.

### Access, search and exports

- [Campaign and widget access](access-characterization.md) compares what six accounts with different permissions can see and do.
- [Participant and subscriber search](search-characterization.md) checks filtered results, totals and email visibility across sessions.
- [Full downloads](export-characterization.md) documents full export checks and the diagnostic SQL override.
- [Incremental downloads](incremental-exports.md) checks successive participant and subscriber exports on strict MySQL.

## Performance and diagnostics

- [Signing baseline for Epic 7](performance-baseline.md) compares paired runs with and without simultaneous search and export.
- [Database and performance checks](performance-checks.md) describes the functional checks that accompany timing measurements.
- [Local JMeter signing check](jmeter.md) explains how to run a signing workload locally and interpret its measurements.
- [Signing failure investigation](signing-failures.md) documents how to reproduce and investigate failures under load.

### Earlier measurements from Epic 2

- [Signing with identical starting data](matched-measurements.md) provides the corrected comparison for Epic 2 using the same fixtures and sessions in both workloads.
- [Isolated signing](signing-measurements.md) records the original signing runs before the starting data was aligned.
- [Signing during search and export](concurrent-measurements.md) records the earlier mixed runs that used extra fixtures only for the competing workload.

## Contributor workflow

- [Git-tracked Markdown issues](agents/issue-tracker.md) explains how to publish, pick up, block and close work in the repository.
- [Triage labels](agents/triage-labels.md) defines the five issue statuses and when to use each one.
- [Domain documentation](agents/domain.md) explains where to record shared terminology and architecture decisions.
