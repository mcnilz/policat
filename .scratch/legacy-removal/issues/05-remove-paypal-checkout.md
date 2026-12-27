# 05: Remove PayPal checkout

**What to build:** Retain campaign billing with manual bank transfer as the sole payment method.

**Blocked by:** None

**Status:** ready-for-agent

- [x] Remove checkout, callback and cancellation handlers, credentials and payment controls. Verify disabled routes cannot mutate orders. Coordinate shared dependencies with tickets 06 and 09.
- [x] Exercise a synthetic order, tax calculation, invoice, authorized manual payment confirmation, activation and quotas. Reject unauthorized approval and verify no duplicate credit.

See the [Epic 4 scope and safeguards](../spec.md#scope-and-safeguards).

## Resolution

Removed all checkout handlers, payment settings, payment buttons and order-specific gateway state. The Symfony probe resolved pay, return and cancel to default/error404. Requests through the proxy left the order unchanged. The retained scenario created a synthetic 100.00 order, calculated 19% tax, issued a 119.00 invoice and denied guest approval even with the form payload. Administrator approval activated 500 emails. Replay left the payment, quota and ticket count unchanged.
