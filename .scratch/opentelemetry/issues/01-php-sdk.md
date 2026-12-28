# 01: Integrate the PHP SDK safely

**What to build:** Connect both Symfony 1 applications and CLI tasks to the official OpenTelemetry PHP SDK with minimal lifecycle hooks. Follow the [epic constraints](../spec.md#implementation-decisions).

**Blocked by:** None

**Status:** ready-for-agent

- [ ] Verify a reproducible PHP 8.5 install, lockfile, platform checks, audit and notices. With collection off by default, boot both apps and run the worker without a receiver, network attempts or shared sampling state.
- [ ] With explicit local configuration, capture a trace, structured log and metric over OTLP from HTTP and CLI. Exercise success, early return, exception and consecutive jobs. Check flush deadlines and no context carry-over.
- [ ] Define an allowlist for names, attributes, units and finite label values before export. Test the spec’s privacy rules at the receiver including resource attributes, SDK diagnostics and exception paths.
- [ ] Set and test finite time, memory, batch, retry and span limits. A missing or stalled receiver cannot change a response, transaction or task outcome. Expose drops without recursive logging.
