# 09: Remove unused dependencies and schema objects

**What to build:** Establish a reproducible installation with only the retained integrations.

**Blocked by:** [08 · Clean up unused routes, settings and assets](08-clean-up-references.md)

**Status:** ready-for-agent

- [x] Check callers, configuration, tracked plugins and transitive dependencies before removing unused packages. Verify locked installation, audit results and third-party notices.
- [x] Trace obsolete fields, tables, relations and fixtures from config/doctrine/schema.yml. Regenerate affected artifacts through the project workflow. Check fresh schema creation, foreign keys, indexes and retained billing, API and referral data. Leave migration consolidation to ticket 11.

See the [Epic 4 scope and safeguards](../spec.md#scope-and-safeguards).

## Resolution

Compared tracked plugins, Composer and npm inputs and lockfiles. The supported runtime already excluded the retired SDKs. No package or lock change was needed. A fresh Composer install, platform check and locked audit passed with zero advisories. Regenerated classes and SQL with doctrine:build --all-classes --sql in a disposable copy and kept affected artifacts only. Removed FacebookTab, its two foreign keys and provider-only fields. Retained billing, offsets, referral and mail export state. Both database checks matched 64 tables, 651 columns, 239 indexes and 112 foreign keys.
