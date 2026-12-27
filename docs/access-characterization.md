# Campaign and widget access

Run `./characterize.ps1 -Scenario access` from the repository root with the [functional test prerequisites](characterization.md). The fixture creates six regular Guard accounts without global privileges. Each signs in through its own Chromium context. The initial data consists of one counted, verified opt-in per widget.

## Expected access

| Actor | Participant scope | Subscriber scope |
| --- | --- | --- |
| North campaign administrator and data owner | North campaign, Park and Lake actions, including signings on both independently owned widgets | Only campaign-owned signings in North, Park and Lake |
| South campaign administrator and data owner | South campaign and Forest action | Campaign-owned signings in South and Forest |
| North member assigned to Park | Park participants only | None |
| First widget owner | Their Park widget only | Their Park widget only |
| Second widget owner | Their distinct Park widget only | Their distinct Park widget only |
| Unrelated account | None | None |

All unlisted resources are denied. Campaign administration alone does not grant access to another owner's widget endpoint. Participant data includes names and subscription flags, with no raw email addresses. Subscriber lists mask addresses. Subscriber files contain the eligible addresses. Only the preparing account may process or retrieve an export, even if another account has equivalent access to the underlying rows.

## Subscriber access decision

The maintainer agreed to remove the participant fallback in `dataComponents::executeList` and `dataActions::buildQuery`. Its historical rationale is unknown. Hide subscriber controls from users without subscriber rights. Return HTTP 403 for direct subscriber list and export requests without those rights. Do not return participant rows, create a download or generate a substitute file. Keep explicit participant requests available within the user's existing permissions.

The [access fixture](../test/characterization/ownership.cjs) requires HTTP 403 for denied lists, searches, export creation, processing and retrieval. The limited member retains explicit participant access. After campaign and widget ownership transfers the original accounts lose access to the affected files, including in their existing sessions. Denials leave download records, incremental marks and files unchanged.

## Reuse

In a fresh scenario, call `const fixtures = await ownership(helpers)` once from `test/characterization/ownership.cjs`. Use `login(helpers, actor, fixtures)` for a new page and `cases(fixtures)` for the expected actor, path, requested mode, effective subscriber mode and eligible row labels. Look up synthetic contacts in `fixtures.widgets[label]` and runtime identifiers in `fixtures.ids`. Additional records need their own expected rows. Search keywords in this fixture support the access probe only. Use the actual signing flow to characterize indexing. Never report fixture values or retained session data.

## Reading results

The scenario checks 84 combinations of actor, resource and view. Authorized users filter through the form and direct pager. Denied pages use the same authenticated contexts to inspect the HTTP 403 dashboard markup and absence of controls without loading its missing portal image. Direct pager and download requests must return access-denied messages. Before and after these probes the scenario compares local digests of signings, keywords, rights, widgets and download records.

Every authorized export must complete and match its expected synthetic contacts in both the browser download and the direct request. The five other sessions must receive a failure response for processing and retrieval. The scenario compares database and CSV file digests across denied requests. It reports creation and preparation failures separately and fails on either. See [issue 09](../.scratch/characterization-tests/issues/09-verify-campaign-and-widget-access-boundaries.md) for the historical failures.
