# 22: Serve content and uploads safely

**What to build:** Let organizers publish localized content and media safely in administration and cross-host embeds.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [x] Check contextual escaping and HTML sanitization in editor, preview and rendered widgets. Preserve supported formatting and translations while preventing unintended active content.
- [x] Verify accepted media displays correctly and rejected files cannot be served or executed. Check upload permissions and storage boundaries.
- [x] Check redirects and link destinations, query parameter handling and form protection with synthetic inputs. Preserve sessionless signing and legitimate external links.
- [x] For schema changes verify fresh installation, forward migration and restore. For SQL, index, counter or cache changes compare cold and warm signing alone and with search and export, recording SQL work, invalidations, tail latency, errors and resource cost.

## Resolution

Media and localization exercised editor, preview and cross-origin publication, supported formatting and rejected active elements, denied uploads, MIME mismatch, truncated content, valid PNG retrieval and link validation. The first upload test needed a writable isolated action-image directory. A redirect regression triggered the network guard during retest. Restoring the local homepage fallback resolved it. See [boundaries](../../../docs/security.md#dashboard-and-public-delivery).
