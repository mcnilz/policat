# 04: Restore action and widget participant exports

**What to build:** Let authorized action managers and independent widget owners download complete participant files on strict MySQL without exposing subscriber addresses.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [x] Reproduce the participant creation failure on the existing PHP 8.5 stack. Trace boolean conversion through Doctrine and persist both download modes unambiguously without relaxing SQL modes or changing the schema.
- [x] Require successful creation, preparation and retrieval for authorized action and widget files in the access and full export scenarios. Keep campaign preparation failures distinguishable from creation failures.
- [x] Compare identities, multiplicities, widget assignments, status and verification. Expect 12 participants and two owned subscribers for Park and four and two per independent widget. Exclude pending records and include counted unverified opt-ins in authorized subscriber files. This historical expectation includes a [confirmed bug](../../../docs/export-characterization.md#subscriber-export-rule).
- [x] Verify participant hashes and absence of raw addresses, including the limited member fallback. Compare browser and direct downloads. Deny other accounts processing and retrieval without disclosures or state changes.

## Resolution

On the original strict stack, nine effective participant requests failed during creation. `a141685` supplies integer values for both modes to the existing Doctrine integer field. The strict export and access scenarios verified the requested counts, eligibility, hashes and address fields. Browser and direct CSVs were byte-identical. Denied attempts left database and CSV file digests unchanged. See the [export and access results](../../../docs/php-modernization.md#reproduce-the-functional-checks).
