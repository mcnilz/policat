# 03: Characterize retries, duplicates and opt-in changes

**What to build:** A supporter can retry or change an opt-in while the organizer can trace which participation and delivery effects belong to each attempt.

**Blocked by:** [02: Characterize signing and verification modes](02-characterize-signing-and-verification-modes.md)

**Status:** ready-for-agent

- [ ] Exercise invalid submissions, retry a pending signing, repeat an already counted signing and opt in later as a counted non-subscriber.
- [ ] Follow the original and latest message links in controlled orders, including replay. Record acceptance, rejection and any additional side effects.
- [ ] Compare record reuse or replacement, normalized search visibility, count deltas, verification, subscription, quotas and mail after each step. Preserve reproducible retry cases for search checks.
- [ ] Distinguish confirmed rules from surprising behavior using source and history. Record unresolved cases separately.
