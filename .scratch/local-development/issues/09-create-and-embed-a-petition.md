# 09: Create and embed a petition

**What to build:** An organizer can create a localized petition from administration and view its signing form on a separate local page.

**Blocked by:** [04: Restore reproducible asset compilation](04-restore-reproducible-asset-compilation.md), [06: Initialize a fresh database and administrator](06-initialize-a-fresh-database-and-administrator.md), [08: Isolate application integrations](08-isolate-application-integrations.md)

**Status:** ready-for-agent

- [x] Automate browser login with the synthetic administrator, creation of a campaign and localized petition requiring confirmation, and publication of a widget.
- [x] Use the generated embed on a separate local page. In a fresh browser session, verify the intended language, action text, form and initial participant count without an administration session.
- [x] Check required dashboard, widget and retained pledge assets load successfully. Capture network destinations and verify no live provider requests occur.
- [x] Provide a repeatable browser test that exposes the initial count and created widget to the signing scenario without relying on fixed database IDs.

## Resolution

The Chromium scenario signed in, created a campaign, action, active English translation and widget, enabled required verification, and rendered the generated script on a different loopback origin in a fresh context. Verified title, text, English form, initial zero count and shared dashboard, pledge and signing assets. External requests fail the test. See [local checks](../../../docs/local-development.md).
