# 07: Protect registration locally

**What to build:** Let operators protect account creation without sending visitors to Google.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Replace registration reCAPTCHA with self-hosted rate limits and honeypots without a protection gap. Provide optional additional local CAPTCHA checks in administration.
- [ ] Exercise normal registration, repeated attempts, trapped submissions and valid and invalid challenges with synthetic accounts. Verify rejected requests create no accounts or mail.
- [ ] Verify both browser and server make no Google requests. Remove obsolete registration configuration and document local controls and recovery from limits.
- [ ] For schema changes verify fresh installation, forward migration and restore. For SQL, index, counter or cache changes compare cold and warm signing alone and with search and export, recording SQL work, invalidations, tail latency, errors and resource cost.
