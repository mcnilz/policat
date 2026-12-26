# 01: Start an isolated development environment

**What to build:** A developer can start the local services from PowerShell 7 on Windows with Docker Desktop and diagnose an unavailable service before installing PoliCAT.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [x] From a clean checkout, documented Compose commands start Nginx, PHP-FPM, MySQL, Memcached and a local mail sink without host PHP, Composer, Node.js or pre-existing networks.
- [x] A repeatable smoke check exercises HTTP through PHP-FPM, a database query, a cache round trip and delivery of a synthetic message to the sink.
- [x] Only loopback ports are published. Networks and volumes belong to the project. No host home mount, external proxy, Varnish, profiler or MongoDB is required.
- [x] Dependency downloads are possible during builds. A controlled network test demonstrates that runtime services cannot contact an external destination.
- [x] Stopping a required service produces an actionable readiness failure. Restarting it restores readiness. Document start, diagnosis and shutdown.

## Resolution

Healthy on Docker Desktop with Compose 5.8.1. Verified both loopback bindings, no default route, SQL, cache, Mailpit capture and failure then recovery with Memcached stopped and restarted. See [local checks](../../../docs/local-development.md).
