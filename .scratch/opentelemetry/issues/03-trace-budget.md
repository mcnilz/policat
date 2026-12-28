# 03: Enforce one paced trace budget per installation

**What to build:** Give production operators an explicit integer limit N for new traces per minute across all PHP workers, applications and CLI entry points. Follow the [epic constraints](../spec.md#implementation-decisions).

**Blocked by:** [01: Integrate the PHP SDK safely](01-php-sdk.md)

**Status:** ready-for-agent

- [x] Decide on the server before expensive recording or child spans. Zero disables new traces. Missing or invalid production settings and unavailable coordination grant no new traces. No percentage or per-process allowance.
- [x] Under sustained concurrent load with a controlled clock, verify admissions spaced by at least 60/N seconds, at most N in any half-open minute and full use under continuous demand. Test minute boundaries, idle periods without stored bursts, worker replacement and contention.
- [x] Reject forged sampling flags, IDs, baggage and malformed context at public boundaries. Only verified internal continuations may share an admission. Exercise replay and prove external input cannot force recording or merge unrelated traces.
- [x] Measure decision time and shared operations for accepted and rejected requests. Bound coordination waits and verify business operations, metrics and error handling continue on denial or outage.

## Resolution

[Single-host requirements](../../../docs/telemetry.md#admission). PHP 8.5 Linux budget test at 60/minute over four simulated minutes measured 240 accepts (p95 10.3 microseconds) and 2,160 denials (7.8 microseconds). A separate controlled run raced four processes every half second for four minutes, replacing all four halfway through. Exactly one grant per second. Each decision attempts one nonblocking lock, reads at most 32 bytes when locked and writes only on admission.

The loopback test admitted one of ten concurrent executions at one per minute. All ten metrics arrived. Zero and absent coordination preserved metrics, including errors under repeated forged and malformed headers. No inherited IDs. The first paced signing attempt verified durable outcomes but failed an equal signal count assertion. No individual counts were retained, so the cause remains unconfirmed. The revised check requires one metric per log and one trace per linked log. The repeat passed with two CLI, 19 frontend and 47 widget signals of each kind. No multi-host claim.
