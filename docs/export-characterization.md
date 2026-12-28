# Full downloads

The [multi-page check](performance-checks.md#search-and-downloads) also covers a
countryless action, filtered resume across confirmation and revocation during preparation.

Use the [functional test prerequisites](characterization.md) and run `./characterize.ps1 -Scenario exports` from the repository root. The fixture checks for STRICT_TRANS_TABLES and requires every authorized creation, preparation and retrieval to succeed. The optional `exports-diagnostic` scenario applies the isolated [SQL override](../test/characterization/exports-diagnostic.yaml) used to reproduce the Epic 2 findings.

## Subscriber export rule

The maintainer corrected the earlier decision after reviewing the verification settings. An authorized subscriber export requires a counted signing, an opt-in and a verified email address in every mode. A signing can count immediately while the address remains unavailable. Exporting it before verification is a privacy bug.

The [fixture filter](../test/characterization/export-helpers.cjs) requires verification. The current subscriber query also requires confirmed consent and restricts ownership. A counted signing with a later unconfirmed choice remains absent. Each widget in this fixture has one eligible subscriber. North has two campaign-owned subscribers and South has one. The increment scenario verifies a waiting address between downloads and checks the isolated newsletter handoff query. It checks bounce diagnostics with distinct values by column name.

## Historical fixture expectations

The [six accounts and grants](access-characterization.md) stay the same. The fixture represents distinct people at the stages observed in [verification](verification.md). It seeds those states directly. Each cell below counts records **per widget**.

| Action | Setting | Widgets | Pending without / with opt-in | Counted unverified without / with opt-in | Counted verified without / with opt-in | Participants | Subscribers |
| --- | --- | ---: | --- | --- | --- | ---: | ---: |
| Park | Optional | 3 | 0 / 0 | 1 / 1 | 1 / 1 | 4 | 2 |
| Lake | Required | 1 | 1 / 1 | 0 / 0 | 1 / 1 | 2 | 1 |
| Forest | Only if subscribing | 1 | 0 / 0 | 1 / 1 | 0 / 1 | 3 | 2 |

North covers 14 participants and three campaign-owned subscribers. Park covers 12 participants and two campaign-owned subscribers. Each separate widget owner can obtain four participants and two subscribers. South and Forest each cover three participants and two subscribers. Counts overlap across scopes.

## Epic 2 observations

The [historical baseline](characterization-baseline.md) returned HTTP 500 for nine participant creation requests and two campaign subscriber preparations. All five action and widget subscriber downloads matched. With the diagnostic overlay, seven participant downloads also matched, including the limited member's fallback when requesting subscriptions. All four campaign preparations then returned HTTP 500. The Epic 2 scenario allowed the reported errors and could not inspect any campaign CSV. See [issue 09](../.scratch/characterization-tests/issues/09-verify-campaign-and-widget-access-boundaries.md) for the integer conversion and missing action findings.

Each successful file matched the sorted multiset of synthetic names, widget assignments, counted status and verification flags. Participant files contained hashes without raw synthetic email addresses. Subscriber files included the matching addresses even for counted, unverified opt-ins, both for campaign-owned actions and independently owned widgets. The pending Lake opt-in was absent.

## Reuse

Call `exportFixtures(helpers)` once from [export-helpers.cjs](../test/characterization/export-helpers.cjs), passing true as a second argument only for an explicitly configured diagnostic. Use [ownership.cjs](../test/characterization/ownership.cjs) for login and cases. Select an authorized case, then call `download(page, test)` or add `{ incremental: true }` for a nonempty action increment. The helper sends the ordinary single-page AJAX requests in the signed-in context. Check `file.error` before using `checkExport(file.body, fixtures, test.subscriber, eligible(fixtures, test))`. The latter returns parsed rows. Pass a narrower expected set for increments. Keep raw CSV bodies and retrieval paths in memory. The PHP hash check receives pairs of synthetic fixture addresses and exported hashes through the isolated job exchange. The parser assumes single-line fields and a semicolon delimiter. The workload covers one preparation page per file.
