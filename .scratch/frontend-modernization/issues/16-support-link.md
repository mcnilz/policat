# 16: Offer an optional support link

**What to build:** Allow operators to direct visitors to their help service while keeping internal contact available.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [x] Allow only administrators to configure, change and clear a validated support URL. Reject unsafe destinations and unauthorized updates.
- [ ] Check both frontend layouts with the URL absent, set, changed and cleared. Verify the destination without visiting it. Include no identity attributes, third-party scripts or automatic external requests.
- [x] Extend the retained contact journey with and without a link. Submit a synthetic request in each state and verify exactly one assigned internal ticket per submission.

## Comments

The support scenario checks the Bootstrap layout, rejected schemes and credentials, anonymous denial, all four URL states and assigned tickets. The same partial is included by the retired dashboard layout, which has no active route.
