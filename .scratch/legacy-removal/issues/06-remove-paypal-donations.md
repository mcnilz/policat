# 06: Remove PayPal donation forms

**What to build:** Keep external donation links independently of integrated payments.

**Blocked by:** None

**Status:** ready-for-agent

- [x] Remove PayPal donation fields, form rendering and provider-specific validation from actions and widgets. Check the widget copy flow.
- [x] Verify default and translated URLs and explanatory text. Test both settings for widget owner editing and the no-link case without opening external sites.

See the [Epic 4 scope and safeguards](../spec.md#scope-and-safeguards).

## Resolution

Removed payment fields, markup, amount validation and inverse-checkbox helpers. The retained browser scenario verified no link, default link, translated appeal and owner override without navigation. It checked the owner fields with editing off and on. Copying initially failed on strict MySQL. Initializing the required subject to inherit the destination translation fixed the import. The test verifies origin, owner, data ownership and empty override.
