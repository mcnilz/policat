# 07: Protect registration locally

**What to build:** Let operators protect account creation without sending visitors to Google.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [x] Replace registration reCAPTCHA with self-hosted rate limits and honeypots without a protection gap. Provide optional additional local CAPTCHA checks in administration.
- [x] Exercise normal registration, repeated attempts, trapped submissions and valid and invalid challenges with synthetic accounts. Verify rejected requests create no accounts or mail.
- [x] Verify both browser and server make no Google requests. Remove obsolete registration configuration and document local controls and recovery from limits.
- [x] For schema changes verify fresh installation, forward migration and restore. For SQL, index, counter or cache changes compare cold and warm signing alone and with search and export, recording SQL work, invalidations, tail latency, errors and resource cost.

## Resolution

The isolated protection scenario enabled registration through administration. Rejected traps, wrong and repeated proofs and rate-limited requests produced no account or queued mail. Valid registrations worked with both settings. The browser network guard and isolated server network ran with the Google integration removed. See [local controls](../../../docs/local-integrations.md#self-hosted-bot-protection) and [measurements](../../../docs/security.md#local-form-protection-measurements).
