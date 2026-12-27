# 02: Prevent duplicate participation and replay

**What to build:** Let a supporter retry or request another link without creating a second participation or exposing a previous signing.

**Blocked by:** 01: Confirm participation deliberately

**Status:** ready-for-agent

- [x] Compare sequential controls with measured overlapping submissions across widgets and languages. One address yields one signing per action and one initial message when required. Different actions remain independent.
- [x] An unchanged confirmed repeat returns the neutral new-submission response without changing data, search terms, counts or mail.
- [x] Resending for an unchanged pending request leaves earlier valid links usable. Try both orders and overlap distinct links. Only the first success affects counts, quota, deliveries and export eligibility.
- [x] For schema changes verify fresh installation, forward migration and restore. For SQL, index, counter or cache changes compare cold and warm signing alone and with search and export, recording SQL work, invalidations, tail latency, errors and resource cost.

## Resolution

[Concurrency](../../../docs/concurrency.md) covered same-link and distinct-link races, both resend orders, sequential controls and simultaneous submissions across English and German widgets. Delaying one worker by 400 ms reproduced duplicate mail even without lock contention. Comparing request start with the stored fractional timestamp fixed that case. Subscriber CSVs contained one verified entry after each distinct-link pair. Fixed-delivery confirmed one target delivery and a separate pending signing on another action for the same address. Retries verified the neutral response and unchanged identity, terms, mail and counters. Maintenance preserved the original request on resend. Billing was disabled and quota remained unchanged. [Matched workloads](../../../docs/security.md#serialized-submissions) cover the SQL change. No schema change.
