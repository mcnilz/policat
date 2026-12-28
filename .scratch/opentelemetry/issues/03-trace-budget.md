# 03: Enforce one paced trace budget per installation

**What to build:** Give production operators an explicit integer limit N for new traces per minute across all PHP workers, applications and CLI entry points. Follow the [epic constraints](../spec.md#implementation-decisions).

**Blocked by:** [01: Integrate the PHP SDK safely](01-php-sdk.md)

**Status:** ready-for-agent

- [ ] Decide on the server before expensive recording or child spans. Zero disables new traces. Missing or invalid production settings and unavailable coordination grant no new traces. No percentage or per-process allowance.
- [ ] Under sustained concurrent load with a controlled clock, verify admissions spaced by at least 60/N seconds, at most N in any half-open minute and full use under continuous demand. Test minute boundaries, idle periods without stored bursts, worker replacement and contention.
- [ ] Reject forged sampling flags, IDs, baggage and malformed context at public boundaries. Only verified internal continuations may share an admission. Exercise replay and prove external input cannot force recording or merge unrelated traces.
- [ ] Measure decision time and shared operations for accepted and rejected requests. Bound coordination waits and verify business operations, metrics and error handling continue on denial or outage.
