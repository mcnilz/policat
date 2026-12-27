# 07: Verify the integrated runtime from a clean checkout

**What to build:** Give maintainers reproducible evidence that the supported installation and all retained workflows work together, including campaign participant downloads.

**Blocked by:** 02 Verify Doctrine models and maintenance on a fresh database, 03 Verify localized participation through confirmation, 05 Prepare campaign exports without a single action, 06 Verify independent incremental action exports

**Status:** ready-for-agent

- [x] Repeat the uncached clean installation, initialization, smoke and browser checks, project-only reset and setup. Record versions, lock stability, platform and audit results, deprecations and unresolved risks.
- [x] Run all twelve regular Epic 2 functional scenarios in isolation with synthetic data and local mail. Compare observed outcomes with the historical baseline and retain failed attempts. Relaxed SQL diagnostics cannot satisfy acceptance.
- [x] Remove remaining allowances for authorized download failures in access, full export and increment checks. Require 14 participants and three owned subscribers for North and three participants and two owned subscribers for South.
- [x] Check campaign CSV headers, row widths, identities, multiplicities, ownership, verification and address fields. Compare browser and direct retrieval and deny every other fixture account processing and retrieval without side effects.
- [x] If SQL, indexes, counters or caching changed, repeat matched cold and warm signing runs alone and with simultaneous search and export. Compare durable counts, failures, SQL, invalidations, tail latency and resource costs.
- [x] Publish redacted reproduction steps and results separately from historical evidence. Report remaining observations without changing deferred product policies. Verify cleanup leaves unrelated resources intact.

## Resolution

The [verification record](../../../docs/php-modernization.md) reports the uncached build, lock and platform checks, both fresh installations and all twelve functional outcomes, including the failed attempts and the strict incremental repeat. Browser and direct export checks matched and both campaign modes passed. The application diff changes the mode value passed to the existing insert and the conditional PHP rendering of the CSV. The matched load comparison remains the Epic 2 measurement baseline.
