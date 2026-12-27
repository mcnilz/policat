# Incremental downloads

Use the [local test prerequisites](characterization.md) and run `./characterize.ps1 -Scenario increments`. Both participant and subscriber increments must succeed on strict MySQL. The optional `increments-diagnostic` scenario applies the [isolated SQL override](export-characterization.md) from Epic 2. Each run starts from fresh synthetic fixtures.

## Incremental CSV rule

Include only newly eligible records that have not appeared in a previous increment for that action and export type. Keep participant and subscriber histories independent. A participant who later confirms a newsletter opt-in belongs in the next eligible subscriber increment without repeating the participant row. Apply the [subscriber verification rule](export-characterization.md#subscriber-export-rule).

Changes to previously exported records, including referral updates, do not trigger another CSV increment. Full exports reflect the current eligible data. Automatic newsletter exports have separate delivery state.

## Unchanged rows and additions

The North manager opens the Park action. The fixture uses an ordinary petition. Before Epic 4 it switched the action to OpenECI solely to expose a provider-specific CSV column. Incremental downloads are offered at action level. A zero in the table means the page reports no new downloads and offers no incremental link. The test makes no unsupported request for an empty CSV.

| Scope | First file | Immediately available | Next file after additions | Full at same cutoff |
| --- | ---: | ---: | ---: | ---: |
| Participants | 12 | 0 | 2 | 14 |
| Subscribers | 1 | 0 | 2 | 3 |

The test takes participants first, then subscribers. After two synthetic verified opt-ins arrive and a previously waiting address is verified, it takes subscribers first. Both additions are participants. Only the campaign-owned widget contributes to the manager's subscriber file. The previously waiting address appears only in the second subscriber increment. The other widget has its own data owner.

Each parsed increment must match its expected identities and multiplicities. Within each scope the combined files must have unique identities and match the full download without intervening signing changes. The test checks the displayed history counts independently. It covers sequential, single-page files. In the [Epic 2 baseline](characterization-baseline.md), strict participant creation returned HTTP 500, leaving all 12 available and the history empty. The SQL diagnostic was needed to compare both histories at that revision.

## Referral display

Only after reconciliation, the test posts the local referral display event for one already exported subscriber. Its previous mail export was marked complete in the fixture. The signing records the display. The historical OpenECI-only "thank you page shown" column is absent. Both full CSVs still match their eligible records. Neither available download history offers another increment. Only that signing becomes pending for mail export. No external OpenECI interaction or mailing list delivery is exercised.

Commit `4a22099` (#148) deliberately requeues a completed mail export on display. The separate CSV marks introduced by the incremental download work (`5b8b211`, `007b74f`) remain in effect. The maintainer confirmed that this update must not trigger another CSV increment.

## File lifetime in Epic 6

Each CSV has its own 24-hour deadline from creation, independent of the last download. Preparation records the exact signing IDs for each page. Unsubscribe and deletion revoke files containing that participation, including participant files. Retrieval and preparation recheck file availability and current authorization. The five-minute job `php symfony policat:expire-downloads --limit=1000` removes expired CSVs, membership and query filters. A failed unlink keeps the file inaccessible and due for cleanup. The expiry table retains the filename independently so cleanup also covers a deleted parent record. Incremental assignments and history survive expiry. External copies remain the responsibility of the data owner.
