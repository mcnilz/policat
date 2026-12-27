# 08: Protect public signing locally

**What to build:** Let legitimate supporters sign and retry embedded forms while operators limit automated submissions.

**Blocked by:** 07: Protect registration locally

**Status:** ready-for-agent

- [ ] Apply local limits and honeypots to public signing. Honor the optional local challenge setting. Ordinary signing has no visible challenge by default.
- [ ] Exercise a separate embed host, legitimate retry, repeated automated submissions and enabled challenge success and failure. Rejected requests add no signing, mail or quota use.
- [ ] Verify localized behavior, no Google traffic and no disclosure of prior participation or supporter data through protection responses or logs.
- [ ] For schema changes verify fresh installation, forward migration and restore. For SQL, index, counter or cache changes compare cold and warm signing alone and with search and export, recording SQL work, invalidations, tail latency, errors and resource cost.
