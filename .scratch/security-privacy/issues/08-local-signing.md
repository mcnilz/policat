# 08: Protect public signing locally

**What to build:** Let legitimate supporters sign and retry embedded forms while operators limit automated submissions.

**Blocked by:** 07: Protect registration locally

**Status:** ready-for-agent

- [x] Apply local limits and honeypots to public signing. Honor the optional local challenge setting. Ordinary signing has no visible challenge by default.
- [x] Exercise a separate embed host, legitimate retry, repeated automated submissions and enabled challenge success and failure. Rejected requests add no signing, mail or quota use.
- [x] Verify localized behavior, no Google traffic and no disclosure of prior participation or supporter data through protection responses or logs.
- [x] For schema changes verify fresh installation, forward migration and restore. For SQL, index, counter or cache changes compare cold and warm signing alone and with search and export, recording SQL work, invalidations, tail latency, errors and resource cost.

## Resolution

Protection, signing and localization passed. The separate embed served the optional challenge and a valid retry worked. Rejected requests did not change signing, queue or quota totals. Known and new addresses returned the same error. Local logs contained no test canaries or proofs. The isolated network and browser guard exercised the local implementation without Google. See [measurements and latency risk](../../../docs/security.md#local-form-protection-measurements).
