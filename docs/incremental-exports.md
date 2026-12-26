# Incremental downloads

Use the [local test prerequisites](characterization.md) and run `./characterize.ps1 -Scenario increments`. Run `./characterize.ps1 -Scenario increments-diagnostic` separately to include participant CSVs with [the same isolated SQL override as the full downloads](export-characterization.md). Both commands start from fresh fixtures. No external service receives data.

## Unchanged rows and additions

The North manager opens the Park action. The fixture uses the OpenECI kind to expose the referral column locally. Incremental downloads are offered at action level. A zero in the table means the page reports no new downloads and offers no incremental link. The test makes no unsupported request for an empty CSV.

| Scope | First file | Immediately available | Next file after additions | Full at same cutoff |
| --- | ---: | ---: | ---: | ---: |
| Participants, diagnostic only | 12 | 0 | 2 | 14 |
| Subscribers, both runs | 2 | 0 | 1 | 3 |

The strict run checks the known participant creation failure (HTTP 500), all 12 still available and no history entry. The diagnostic run takes participants first, then subscribers. After two synthetic verified opt-ins arrive, it takes subscribers first. Both additions are participants, but only the campaign-owned widget contributes to the manager's subscriber file. The other widget has its own data owner.

Each parsed increment must match its expected identities and multiplicities. Within each scope the combined files must have unique identities and match the full download without intervening signing changes. The test checks the displayed history counts independently. It covers sequential, single-page files and excludes concurrency, resuming old files and the 100,000-row cap.

## Referral display

Only after reconciliation, the test posts the local referral display event for one already exported subscriber. Its previous mail export was marked complete in the fixture. The full CSV changes the "thank you page shown" field for that row alone. Neither available download history offers another increment. Only that signing becomes pending for mail export. No external OpenECI interaction or mailing list delivery is exercised.

Commit `4a22099` (#148) deliberately requeues a completed mail export on display. The separate CSV marks introduced by the incremental download work (`5b8b211`, `007b74f`) remain in effect. This explains the repeat eligibility for mail. Whether organizers should also receive an updated CSV increment is unresolved.
