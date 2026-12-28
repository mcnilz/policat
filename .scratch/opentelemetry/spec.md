# Epic 7B · OpenTelemetry

**Status:** ready-for-agent

**Blocked by:** None. [Epic 7 · Database and Performance](../database-performance/spec.md#resolution) is complete. Start with [01: Integrate the PHP SDK safely](issues/01-php-sdk.md).

## Problem Statement

Operators need to tell whether a slow signing reflects validation, database contention, cache activity or delayed mail. A response alone cannot establish what committed. The [cache investigation](../database-performance/issues/01-diagnose-signing-http-500.md#resolution) reproduced HTTP 500 after a lock disappeared, including after a confirmation committed. The fix in `b146fb0` already treats that condition as a miss. Keep it as a regression control. Earlier individual incidents without diagnostics cannot all be attributed retrospectively.

## Solution

Use the official [OpenTelemetry PHP SDK](https://opentelemetry.io/docs/languages/php/) for traces, logs and metrics over OTLP. Keep Symfony 1 integration small and independent of the optional local Collector and self-hosted Grafana LGTM stack. Provide automatically configured dashboards and a tested route from a recorded error to its trace and related logs.

## User Stories

- As an operator, I can distinguish rejected input from a broken confirmation and inspect tail latency even when no traces are recorded.
- As an organizer, I want delayed confirmation mail detected before supporters start retrying.
- As a supporter, I can sign and confirm privately even when collection fails.
- As a maintainer, I can compare database and cache activity during concurrent searches and downloads and quantify the cost of observation.

## Issues

- [01: Integrate the PHP SDK safely](issues/01-php-sdk.md)
- [02: Provision the optional local Grafana stack](issues/02-local-stack.md)
- [03: Enforce one paced trace budget per installation](issues/03-trace-budget.md)
- [04: Measure signing and confirmation outcomes](issues/04-request-signals.md)
- [05: Observe database and cache work under contention](issues/05-data-access.md)
- [06: Observe queue delay and delivery attempts](issues/06-mail.md)
- [07: Connect same-origin widget AJAX to PHP](issues/07-widget.md)
- [08: Verify overhead, isolation and recovery](issues/08-verification.md)

## Implementation Decisions

- With collection enabled, measure every handled request and error independently of tracing. Bound repeated logs. Admit new production traces early on the server against one evenly paced installation-wide budget per minute. Neither browser input nor additional workers may enlarge it. Stay operational without telemetry and fail closed for new admissions when coordination fails.
- Follow same-origin widget AJAX through PHP to PDO/MySQL and Memcached client calls. Include the queue, worker and other useful service boundaries where practical. Distinguish verified continuation, asynchronous links and time correlation. Compare [Performance Schema summaries](https://dev.mysql.com/doc/refman/8.4/en/performance-schema-statement-summary-tables.html) by interval only. Never assign server aggregates to a trace.
- Inspect [widget AJAX](../../web/js/policat_widget.js), [signing and validation](../../apps/widget/modules/widget/actions/actions.class.php), the [cache shim](../../lib/memcacheshim/memcacheshim.class.php) and [mail spool](../../lib/mailer/policatDoctrineSpool.class.php). Specific hooks, coordination storage, propagation mechanisms and [local LGTM packaging](https://grafana.com/docs/opentelemetry/docker-lgtm/) are candidates to verify against cost and privacy limits.
- Apply [privacy safeguards](../../docs/security.md) before data leaves each producer. Exclude supporter and organizer data, identifiers, addresses, tokens, cookies, headers, payloads, raw URLs, SQL and parameters, cache keys and values, free-form errors and sensitive stack details. Keep generated trace and span IDs in restricted diagnostic context only, never metric labels or shared HTML. Do not trust incoming context or propagate it to third parties.

## Testing Decisions

Use isolated synthetic fixtures and Mailpit only. Seed distinct canaries in prohibited fields and inspect all signals, diagnostics and cached responses, including failure paths. Keep raw captures local. Test each slice with collection off and with its dependencies unavailable.

Repeat the [JMeter workflow](../../docs/jmeter.md) and [integrated controls](../../docs/performance-checks.md#integrated-verification) with fixed fixtures, concurrency, duration and application limits. Run cold and warm signing alone and with simultaneous filtered search and CSV export overlapping both submission and confirmation. Verify 18 new signings plus the control, no extra duplicate delivery, no pending confirmations, public counts and authorized search and export results.

Report sample sizes, completed signings and requests per second, errors, per-operation p50/p95/p99, queue lag, SQL counts and time, transactions, cache hits and invalidations, PHP peak memory, CPU, RAM, disk I/O, network volume and storage growth. Separate application and telemetry costs, report drops and distinguish independent measurements from dashboard estimates. Retain failed runs and state limits on inference.

## Out of Scope

No infrastructure replacement, frontend port, framework or queue migration, bespoke distributed tracing platform, live traffic, deployment or capacity claim. Keep [Epic 8](../../docs/modernization-plan.md#epic-checklist) separate. Close only after verifying all eight issues together and recording residual risks.
