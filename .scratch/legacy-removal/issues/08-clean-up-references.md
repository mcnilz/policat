# 08: Clean up unused routes, settings and assets

**What to build:** Check the combined result for references that individual removals missed.

**Blocked by:** [01 · Remove Facebook page tabs](01-remove-facebook-tabs.md), [02 · Remove Tawk.to](02-remove-tawk.md), [03 · Retire XHProf and XHGui](03-remove-profiling-hooks.md), [04 · Remove the Rapidmail adapter](04-remove-rapidmail.md), [05 · Remove PayPal checkout](05-remove-paypal-checkout.md), [06 · Remove PayPal donation forms](06-remove-paypal-donations.md), [07 · Remove OpenECI](07-remove-openeci.md)

**Status:** ready-for-agent

- [x] Review both applications, shared templates, translations, generated assets, task registration, schedules and setup examples. Remove only references exclusive to retired features.
- [x] Rebuild assets from source and check dashboard, embedded forms and pledge pages for missing resources. Preserve shared translations, notices and network isolation.

See the [Epic 4 scope and safeguards](../spec.md#scope-and-safeguards).

## Resolution

Reviewed tracked routing, applications, settings, templates, translations, Grunt sources, schedules and setup files. Removed unused payment images, amount and form translations, iframe scripts and theme restrictions. Kept shared icons, translations, network denials and notices. Grunt built from source. The network guard passed for dashboard, ordinary embeds, localized pages and the pledge journey in waves.
