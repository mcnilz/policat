# 22: Serve content and uploads safely

**What to build:** Let organizers publish localized content and media safely in administration and cross-host embeds.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Check contextual escaping and HTML sanitization in editor, preview and rendered widgets. Preserve supported formatting and translations while preventing unintended active content.
- [ ] Verify accepted media displays correctly and rejected files cannot be served or executed. Check upload permissions and storage boundaries.
- [ ] Check redirects and link destinations, query parameter handling and form protection with synthetic inputs. Preserve sessionless signing and legitimate external links.
- [ ] For schema changes verify fresh installation, forward migration and restore. For SQL, index, counter or cache changes compare cold and warm signing alone and with search and export, recording SQL work, invalidations, tail latency, errors and resource cost.
