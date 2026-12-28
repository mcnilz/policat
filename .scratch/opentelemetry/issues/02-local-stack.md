# 02: Provision the optional local Grafana stack

**What to build:** Let operators inspect synthetic OTLP data on their own machine using a separate Compose file. Follow the [epic constraints](../spec.md#implementation-decisions).

**Blocked by:** [01: Integrate the PHP SDK safely](01-php-sdk.md)

**Status:** ready-for-agent

- [ ] Start from empty volumes with the extra file. Pin and document the Collector and Grafana LGTM components, limits and retention. Keep ingestion internal, UI access loopback-only and external reporting disabled.
- [ ] Automatically provision trace, log and metric data sources with stable references. Query all three SDK probes in Grafana after startup and recreation without manual edits.
- [ ] Document and test start, health checks, stop and project-only cleanup. The base Compose setup still works alone and no application service waits for telemetry readiness.
