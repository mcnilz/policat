# 05: Characterize targeted actions and waves

**What to build:** A campaign manager can trace participation across target selection, additional waves and delivery to synthetic contacts.

**Blocked by:** [02: Characterize signing and verification modes](02-characterize-signing-and-verification-modes.md)

**Status:** ready-for-agent

- [x] Identify locally retained targeted action kinds and record a reason for each exclusion. Keep external delivery disabled throughout.
- [x] For each retained kind, exercise no matching target, a matching target, repeated participation and an additional wave. Use separate synthetic contacts and ordinary confirmation links where applicable.
- [x] Compare signing reuse, linked contacts, wave state, scheduled work, counts and quota deltas before and after each transition.
- [x] Reconcile intended recipients and captured messages in Mailpit. Identify missing or duplicate deliveries without publishing addresses.

## Comments

Open question on 528bba7 with `./characterize.ps1 -Scenario waves` and required verification. Select one contact on a fresh list or pledge action, confirm, process delivery and select the same contact again. The supporter receives another confirmation despite no new wave. Following it leaves the count and schedule unchanged. Should the extra confirmation be suppressed? `ContactTable` excludes linked contacts, but `PetitionSigningForm::doSave` still reaches `UtilEmailValidation::send` on the existing signing. Commit 2e3e885 documents signing reuse without establishing an intent for repeated email. The test records the extra message without requiring it.

Maintainer decision after review. [Only new recipients trigger a wave confirmation](../../../docs/waves.md#repeat-recipient-selection). Never deliver again to previously contacted recipients for the same signing.

## Resolution

The [wave scenario and observations](../../../docs/waves.md) passed on 528bba7 with isolated Docker services. Both kinds started empty and ignored an unmatched contact. Each reused one counted signing across two sent waves. Mailpit captured four distinct target deliveries, zero missing or duplicate target deliveries and eight supporter confirmations including four repeats. Scheduled work cleared and quota deltas stayed zero with billing disabled.
