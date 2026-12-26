# Participant and subscriber search

Run `./characterize.ps1 -Scenario search` with the [functional test prerequisites](characterization.md). The [scenario](../test/characterization/search.cjs) signs in through Chromium and reads the regular AJAX pager in each actor's own session. It compares visible names as a multiset and checks the total and the presence of the subscriber email column. Synthetic names are unique. [Access](access-characterization.md) separately covers the Filter button and denied requests.

## Expected scopes and observations

The [export fixtures](export-characterization.md) supply 19 signings and the expected sets for 16 authorized routes. The normalized prefix matches all fixture names. The campaign data owners see 14 North participants and three North subscribers, or three South participants and two South subscribers. Each independent widget owner sees four participants and two subscribers. The limited member sees 12 Park participants even when requesting subscribers, without the email column.

Counted unverified opt-ins appear within each owner's subscriber scope. The pending opt-in stays out of the rows. As in the [download findings](export-characterization.md), eligibility under `PetitionSigningTable::andQuerySubscriber` is an observation. Whether unverified opt-ins should be visible remains a consent question.

Adding 41 distinct campaign-owned verified opt-ins to Park yields pages of 20, 20 and one for the matching prefix and action in both views. The scenario checks every name exactly once across each set of pages, including the later pages with fast filter validation. The original filter still returns its 12 participants.

## Checking index changes

The bulk fixtures seed only name keywords. A separate public widget follows the [retry flow](retries.md) with required verification. Searches by accented prefix, uppercase email and combined terms check both the filtered pending total and visible rows. Before confirmation only the pending total matches. Replacement drops the old surname. The latest confirmation makes exactly one row visible under the new terms. A conflicting second term gives zero results. All three stored terms match at each stage and there are no orphan terms. This covers the prefix matching in `PetitionSigningTable::query` and normalization in `PetitionSigningSearchTable` (history `b913223`).

## Repeating one search during measurements

Create `fixtures` once with `exportFixtures(helpers)` and use `login(helpers, 'manager', fixtures)` from [ownership.cjs](../test/characterization/ownership.cjs) for a dedicated page. Keep measured signings in a separate campaign. Call `await filteredSearch(page, fixtures)` from [search-helpers.cjs](../test/characterization/search-helpers.cjs) per iteration. It performs one campaign pager GET with a normalized prefix and action filter, checks the 12 Park identities and returns the count. Timing the whole call includes browser DOM parsing and checks. Keep query strings, responses and assertion details local.
