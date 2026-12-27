# 04: Restore action and widget participant exports

**What to build:** Let authorized action managers and independent widget owners download complete participant files on strict MySQL without exposing subscriber addresses.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Reproduce the participant creation failure on the existing PHP 8.5 stack. Trace boolean conversion through Doctrine and persist both download modes unambiguously without relaxing SQL modes or changing the schema.
- [ ] Require successful creation, preparation and retrieval for authorized action and widget files in the access and full export scenarios. Keep campaign preparation failures distinguishable from creation failures.
- [ ] Compare identities, multiplicities, widget assignments, status and verification. Expect 12 participants and two owned subscribers for Park and four and two per independent widget. Exclude pending records and include counted unverified opt-ins in authorized subscriber files.
- [ ] Verify participant hashes and absence of raw addresses, including the limited member fallback. Compare browser and direct downloads. Deny other accounts processing and retrieval without disclosures or state changes.
