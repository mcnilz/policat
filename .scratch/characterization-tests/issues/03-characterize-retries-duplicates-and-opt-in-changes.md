# 03: Characterize retries, duplicates and opt-in changes

**What to build:** A supporter can retry or change an opt-in while the organizer can trace which participation and delivery effects belong to each attempt.

**Blocked by:** [02: Characterize signing and verification modes](02-characterize-signing-and-verification-modes.md)

**Status:** ready-for-agent

- [x] Exercise invalid submissions, retry a pending signing, repeat an already counted signing and opt in later as a counted non-subscriber.
- [x] Follow the original and latest message links in controlled orders, including replay. Record acceptance, rejection and any additional side effects.
- [x] Compare record reuse or replacement, normalized search visibility, count deltas, verification, subscription, quotas and mail after each step. Preserve reproducible retry cases for search checks.
- [x] Distinguish confirmed rules from surprising behavior using source and history. Record unresolved cases separately.

## Resolution

Implemented in 3e89386. `./characterize.ps1 -Scenario retries` passed against the application at 3f9fc9d. See the [observed transitions and reusable fixture](../../../docs/retries.md).

The server rejected both invalid addresses and the counted duplicate. Retry and later opt-in each replaced one row. Three confirmations reached Mailpit. Replaced links failed even though HTTP status was 200. Current links replayed without additional count, mail or quota effects. Three normalized terms matched each surviving record and no orphan terms remained. Administration and the refreshed public counter agreed on 0 → 1 → 0 → 1. The maintainer subsequently confirmed that [the original signing must remain counted](../../../docs/retries.md#later-opt-in-decision).
