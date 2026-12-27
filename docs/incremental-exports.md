# Incremental downloads

Use the [local test prerequisites](characterization.md) and run `./characterize.ps1 -Scenario increments`. Both participant and subscriber increments must succeed on strict MySQL. The optional `increments-diagnostic` scenario applies the [isolated SQL override](export-characterization.md) from Epic 2. Each run starts from fresh synthetic fixtures.

## Unchanged rows and additions

The North manager opens the Park action. The fixture uses the OpenECI kind to expose the referral column locally. Incremental downloads are offered at action level. A zero in the table means the page reports no new downloads and offers no incremental link. The test makes no unsupported request for an empty CSV.

| Scope | First file | Immediately available | Next file after additions | Full at same cutoff |
| --- | ---: | ---: | ---: | ---: |
| Participants | 12 | 0 | 2 | 14 |
| Subscribers | 2 | 0 | 1 | 3 |

The test takes participants first, then subscribers. After two synthetic verified opt-ins arrive, it takes subscribers first. Both additions are participants. Only the campaign-owned widget contributes to the manager's subscriber file. The other widget has its own data owner.

Each parsed increment must match its expected identities and multiplicities. Within each scope the combined files must have unique identities and match the full download without intervening signing changes. The test checks the displayed history counts independently. It covers sequential, single-page files. In the [Epic 2 baseline](characterization-baseline.md), strict participant creation returned HTTP 500, leaving all 12 available and the history empty. The SQL diagnostic was needed to compare both histories at that revision.

## Referral display

Only after reconciliation, the test posts the local referral display event for one already exported subscriber. Its previous mail export was marked complete in the fixture. The full CSV changes the "thank you page shown" field for that row alone. Neither available download history offers another increment. Only that signing becomes pending for mail export. No external OpenECI interaction or mailing list delivery is exercised.

Commit `4a22099` (#148) deliberately requeues a completed mail export on display. The separate CSV marks introduced by the incremental download work (`5b8b211`, `007b74f`) remain in effect. This explains the repeat eligibility for mail. Whether organizers should also receive an updated CSV increment is unresolved.
