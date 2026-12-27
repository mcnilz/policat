# Epic 4 · Legacy Removal & Simplification

**Status:** ready-for-agent

## Goal

Remove retired integrations before frontend modernization so operators can install a smaller self-hosted platform and contributors can start future database changes from a verified schema. Epic 1 isolated external services locally. Epic 3 established the supported PHP runtime. The [roadmap](../../docs/modernization-plan.md#epic-checklist) assigns the remaining removal work to L7 and the final baseline to L8.

## Scope and safeguards

Follow the [integration decisions](../../docs/local-integrations.md). Keep billing, manual transfers, external donation links, sharing, internal tickets, general referrals, the newsletter provider interface, API v2 and bounce handling. Keep registration protection until its local replacement is ready in Epic 6. Epic 5 owns new sharing and support controls. Epic 7 evaluates profiling alternatives.

Use a focused change for each removal. Trace callers, data, configuration, routes and tests first. Capture retained behavior before editing. Verify removal at application level as the local proxy already blocks some routes. Use isolated containers, synthetic data and a local mail sink. Keep external delivery and live integrations disabled. Follow the [architecture](../../docs/architecture.md), [dependency guidance](../../docs/dependencies.md) and [security checks](../../docs/security.md).

## Tickets

- [x] [01 · Remove Facebook page tabs](issues/01-remove-facebook-tabs.md) (L7)
- [x] [02 · Remove Tawk.to](issues/02-remove-tawk.md) (L7)
- [x] [03 · Retire XHProf and XHGui](issues/03-remove-profiling-hooks.md) (L7)
- [x] [04 · Remove the Rapidmail adapter](issues/04-remove-rapidmail.md) (L7)
- [x] [05 · Remove PayPal checkout](issues/05-remove-paypal-checkout.md) (L7)
- [x] [06 · Remove PayPal donation forms](issues/06-remove-paypal-donations.md) (L7)
- [x] [07 · Remove OpenECI](issues/07-remove-openeci.md) (L7)
- [x] [08 · Clean up unused routes, settings and assets](issues/08-clean-up-references.md) (L7)
- [x] [09 · Remove unused dependencies and schema objects](issues/09-clean-up-dependencies-and-schema.md) (L7)
- [x] [10 · Verify the cleaned installation and retained workflows](issues/10-verify-clean-installation.md) (L7)
- [x] [11 · Consolidate historical database migrations](issues/11-consolidate-migrations.md) (L8)

## Completion criteria

- [x] Retired integrations have no remaining runtime entry points, scheduled jobs or required credentials. Each retained feature has recorded regression evidence.
- [x] A clean checkout builds reproducibly. Fresh installations agree before and after consolidation on the retained schema and required data.
- [x] The final ticket demonstrates a forward migration and restoration from the new baseline. Both applications and CLI checks pass on the final installation.
- [x] Record evidence in each ticket and update the roadmap when closing this epic.

Historical installation upgrades, deployment, broad refactoring and unrelated behavior changes are outside this epic. Retain historical measurements as evidence and record any fixture changes that affect comparison.

## Resolution

Tickets 01–09 document the removals and retained behavior. [Ticket 10](issues/10-verify-clean-installation.md#resolution) records the cleaned reference. [Ticket 11](issues/11-consolidate-migrations.md#resolution) verifies version 0 against it and records the remaining characterization findings.
