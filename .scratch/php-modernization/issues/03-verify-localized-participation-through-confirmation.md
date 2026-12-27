# 03: Verify localized participation through confirmation

**What to build:** Let an organizer publish a translated action and a supporter complete participation through the embedded widget and local confirmation mail.

**Blocked by:** 01 Install PHP 8.5 from one shared lockfile

**Status:** ready-for-agent

- [x] Use separate Guard sessions to verify login, retained campaign permissions and denied access. Create and translate an action, then embed it on a separate host.
- [x] Exercise English and German forms, FormExtra validation and localized country choices. Verify Malagasy and project-specific country data remain available. Record the known blank consent label observation separately.
- [x] Submit a synthetic signing, verify pending state, process the mail task into the local sink and follow the rendered confirmation link. Confirm no external delivery.
- [x] Without manually clearing caches, verify the previously loaded widget reflects the confirmed count within the established refresh window. Check filtered administrator search and durable status. Ensure warnings do not corrupt responses or mail.

## Resolution

The `access`, `localization`, `signing` and `search` scenarios verified separate Guard sessions, translated embeds, country choices, FormExtra, pending and verified states, Mailpit delivery and filtered administration. The warmed widget reached a count of one after confirmation. The blank German consent label still used the English fallback. See the [functional evidence](../../../docs/php-modernization.md#reproduce-the-functional-checks).
