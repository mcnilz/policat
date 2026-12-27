# 24: Isolate private responses and errors

**What to build:** Keep private responses out of shared caches while preserving correct public widget delivery.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [x] Allow shared caching only for demonstrated public responses. Verify bypass and no-store for administration, exports, sensitive links, mutations and private errors.
- [x] Compare cold and warm requests across hosts, users, cookies, locales, widgets and methods. Check headers and bodies for cross-request markers and measure public counter freshness.
- [x] Verify normal routes expose no stress codes or development controllers. Inspect logs, redirects, traces and referrers for sensitive markers. Distinguish tested local cache behavior from untested deployment assumptions.
- [x] For schema changes verify fresh installation, forward migration and restore. For SQL, index, counter or cache changes compare cold and warm signing alone and with search and export, recording SQL work, invalidations, tail latency, errors and resource cost.

## Resolution

Isolation tested FastCGI on the local gateway with two hosts, widgets and languages, anonymous hits and bypasses, private dashboard access, invalid link methods and unavailable development controllers. Signing observed the updated count 57.8 seconds after starting the mail confirmation flow. See [boundaries](../../../docs/security.md#dashboard-and-public-delivery) and [measurements](../../../docs/security.md#response-isolation-measurements).
