# 02: Remove Tawk.to

**What to build:** Remove live chat from both frontend layouts and their menus.

**Blocked by:** None

**Status:** ready-for-agent

- [x] Remove the loader, user attributes, keyed hash generation and chat settings. Verify no chat script or request appears in either layout.
- [x] Exercise the existing contact form and internal ticket workflow with synthetic accounts. Leave the optional support link for Epic 5.

See the [Epic 4 scope and safeguards](../spec.md#scope-and-safeguards).

## Resolution

Removed both loaders, menu attributes and the Store group. The browser network guard passed. In the retained scenario a guest posted the contact form and the assigned synthetic administrator received one internal ticket. The manual payment also created a ticket. Support link configuration remains in Epic 5.
