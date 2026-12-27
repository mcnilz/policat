# 14: Group additional deletion notices

**What to build:** Give each owner prompt notice of the first deletion and one useful summary when further tasks arrive.

**Blocked by:** 13: Deliver a private deletion task

**Status:** ready-for-agent

- [x] Keep every ticket immediately visible. Additional tickets within the first owner's fixed 24-hour window do not postpone its end.
- [x] Run workers around the boundary. Send exactly one generic summary only if additional tickets arrived. Repeated runs do not duplicate it.
- [x] Verify an independent immediate notice for another owner, no empty summary, a subsequent window and no supporter details in either notice.
- [x] For schema changes verify fresh installation, forward migration and restore. For SQL, index, counter or cache changes compare cold and warm signing alone and with search and export, recording SQL work, invalidations, tail latency, errors and resource cost.

## Resolution

Deletion notices verified independent owners, immediately visible tasks, a late arrival with no deadline shift, no empty summary, a later window and repeat passes on both sides of the boundary. Generic notices reached Mailpit without test addresses. See [measurements](../../../docs/security.md#mail-cancellation-and-deletion-notice-measurements).
