# 06: Verify independent incremental action exports

**What to build:** Let an action manager import new participants and subscribers independently and reconcile each history with a full download on strict MySQL.

**Blocked by:** 04 Restore action and widget participant exports

**Status:** ready-for-agent

- [x] Fail the regular increment scenario on authorized creation or preparation errors. Require 12 Park participants and two owned subscribers initially. Check history counts and no immediate repeat offer in each scope.
- [x] Add two verified opt-ins with different owners. Reverse download order and require one new owned subscriber and two new participants. Verify neither history consumes the other scope’s rows.
- [x] Compare identities and multiplicities for each scope. Require disjoint increments whose union equals the full file at the same cutoff.
- [x] Verify the referral display changes only the expected full-file row and reopens mail export separately. Record CSV availability without introducing a new eligibility policy.

## Resolution

The strict `increments` scenario passed with 12 then two Park participants and two then one subscribers. Those sets reconciled independently with the 14-row and three-row full files. Each immediate repeat had zero available rows. The referral event changed one full-file row, requeued one mail export and left both CSV histories at zero. See the [incremental results](../../../docs/php-modernization.md#reproduce-the-functional-checks).
