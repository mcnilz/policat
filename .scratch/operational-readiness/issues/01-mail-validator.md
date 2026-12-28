# 01: Remove the local mail validator exception before production

**What to build:** Block any production release until Symfony and Swiftmailer can use a supported, patched validator and the temporary local audit exception is removed. Keep external delivery disabled throughout verification.

**Blocked by:** None

**Status:** ready-for-agent

- [ ] Resolve a compatible mail dependency set without aliasing the validator or ignoring platform constraints. Check the [4.0.7 fixes](https://github.com/egulias/EmailValidator/releases/tag/4.0.7) or a later supported release against all current advisories.
- [ ] Remove the local exception, restore the direct Docker audit and verify a clean PHP 8.5 install, platform checks and unfiltered `composer audit --locked` in CI.
- [ ] Verify valid international addresses, malformed input rejection, signing, worker retries and cancellation with synthetic data and Mailpit.
- [ ] Record release evidence before allowing public traffic or real delivery.

## Comments

28 December 2026 · Composer found 4.0.7 but Swiftmailer 6.4.3 requires ^2.0 or ^3.1. The local Dockerfile alone tolerates PKSA-q5t3-8g8c-p7t9, PKSA-vkg8-98zx-4wms and PKSA-drj8-zmg7-q2hs on egulias/email-validator 3.2.6. Never promote this image.
