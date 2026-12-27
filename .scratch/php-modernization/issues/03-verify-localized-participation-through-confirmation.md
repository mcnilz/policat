# 03: Verify localized participation through confirmation

**What to build:** Let an organizer publish a translated action and a supporter complete participation through the embedded widget and local confirmation mail.

**Blocked by:** 01 Install PHP 8.5 from one shared lockfile

**Status:** ready-for-agent

- [ ] Use separate Guard sessions to verify login, retained campaign permissions and denied access. Create and translate an action, then embed it on a separate host.
- [ ] Exercise English and German forms, FormExtra validation and localized country choices. Verify Malagasy and project-specific country data remain available. Record the known blank consent label observation separately.
- [ ] Submit a synthetic signing, verify pending state, process the mail task into the local sink and follow the rendered confirmation link. Confirm no external delivery.
- [ ] Without manually clearing caches, verify the previously loaded widget reflects the confirmed count within the established refresh window. Check filtered administrator search and durable status. Ensure warnings do not corrupt responses or mail.
