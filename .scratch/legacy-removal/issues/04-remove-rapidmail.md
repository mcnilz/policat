# 04: Remove the Rapidmail adapter

**What to build:** Keep the newsletter export interface usable without a registered provider.

**Blocked by:** None

**Status:** ready-for-agent

- [x] Remove Rapidmail registration, settings, field mappings and provider calls. Verify empty provider configuration in administration and the scheduled export task without outgoing requests.
- [x] Check signing, confirmed opt-ins and manual subscriber downloads. Preserve provider-independent export state separately from CSV download history.

See the [Epic 4 scope and safeguards](../spec.md#scope-and-safeguards).

## Resolution

Removed the adapter and registration. The empty registry hides the provider form on the action token page. The scheduled policat:mailexport task exited successfully inside the isolated network. Verification exercised both opt-in choices. Incremental subscriber downloads returned two initial rows and one addition. The referral event changed only the selected mail export state and did not reopen either CSV increment.
