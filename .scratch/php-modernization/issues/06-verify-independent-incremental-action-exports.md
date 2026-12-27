# 06: Verify independent incremental action exports

**What to build:** Let an action manager import new participants and subscribers independently and reconcile each history with a full download on strict MySQL.

**Blocked by:** 04 Restore action and widget participant exports

**Status:** ready-for-agent

- [ ] Fail the regular increment scenario on authorized creation or preparation errors. Require 12 Park participants and two owned subscribers initially. Check history counts and no immediate repeat offer in each scope.
- [ ] Add two verified opt-ins with different owners. Reverse download order and require one new owned subscriber and two new participants. Verify neither history consumes the other scope’s rows.
- [ ] Compare identities and multiplicities for each scope. Require disjoint increments whose union equals the full file at the same cutoff.
- [ ] Verify the referral display changes only the expected full-file row and reopens mail export separately. Record CSV availability without introducing a new eligibility policy.
