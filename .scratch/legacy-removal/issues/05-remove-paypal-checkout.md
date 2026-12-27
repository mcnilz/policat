# 05: Remove PayPal checkout

**What to build:** Retain campaign billing with manual bank transfer as the sole payment method.

**Blocked by:** None

**Status:** ready-for-agent

- [ ] Remove checkout, callback and cancellation handlers, credentials and payment controls. Verify disabled routes cannot mutate orders. Coordinate shared dependencies with tickets 06 and 09.
- [ ] Exercise a synthetic order, tax calculation, invoice, authorized manual payment confirmation, activation and quotas. Reject unauthorized approval and verify no duplicate credit.

See the [Epic 4 scope and safeguards](../spec.md#scope-and-safeguards).
