# Overlapping submissions and confirmations

Run `./characterize.ps1 -Scenario concurrency` with the [local prerequisites](characterization.md). Each pair starts on an empty English petition requiring verification. The supporter opts in. Billing and thank-you mail are off.

1. For the confirmation case, submit once and run the mail worker. Open the same link from the single matching Mailpit message twice.
2. On another petition, POST the same completed widget form twice. Leave both emails unopened.
3. For each case compare a sequential control with three simultaneous pairs on fresh petitions. Process the queue again, compare stored rows with administrator searches by email and wait up to 90 seconds for each public counter.

Only this scenario enables the PHP-FPM timing probe. Each marked request records two monotonic timestamps in the disposable container, from PHP entry to shutdown. The runner subtracts the later start from the earlier finish. It requires a positive intersection for parallel requests and none for controls. This proves overlap in PHP. SQL interleaving is unknown. A passing run means the observations reconcile, even if a duplicate is reported.

## Observations at 7bbd2d8

Both requests in every pair returned HTTP 200 with a valid form response or the confirmation widget.

| Pair | PHP overlap in ms (negative for gap) | Pending | Counted and verified | Opt-ins | Messages delivered including setup |
| --- | --- | --- | --- | --- | --- |
| Confirm sequentially | −8.386 | 0 | 1 | 1 | 1 |
| Confirm concurrently | 20.221, 28.268, 22.200 | 0 | 1 | 1 | 1 |
| Submit sequentially | −4.337 | 1 | 0 | 1 | 2 |
| Submit concurrently | 88.767, 121.033, 136.969 | 2 | 0 | 2 | 2 |

Outcomes were consistent within each set of three. Each surviving row matched all three normalized terms. No orphan terms remained. Searches returned only counted rows and reported pending matches separately. Public counts agreed. Each submission pair queued two messages. Confirmations retained the original row and queued nothing further. Workers emptied the queue without changing the rows. No case consumed quota.

## Participation rule

The maintainer confirmed that each email address may participate only once per action, across widgets and languages. Concurrent requests must preserve a single participation. A [later opt-in](retries.md#later-opt-in-decision) or [additional recipient wave](waves.md) must not add another participant. The historical reason for the non-unique index remains unknown.

The [validator](../lib/validator/ValidatorUniqueEmail.class.php) currently reports a previous participation to the submitter for ordinary counted duplicates. This can disclose whether someone participated. The maintainer agreed to silently ignore an unchanged repeat of a confirmed participation. Return the same neutral public response as for a new submission, preserve the confirmed data and count, and send no further mail.

Several confirmation links may coexist for the same unchanged pending request. Only the first successful confirmation takes effect. Issuing another link must leave earlier valid links usable until one succeeds. Apply the transition atomically so concurrent use of different links and replay of the same link cannot repeat any effects. A separate opt-in or recipient wave is a distinct request.

Verify simultaneous identical submissions produce one pending participation and one initial message. Test a legitimate resend separately, using both link orders and concurrent confirmation. Check counts, deliveries, quota and export eligibility after replay.

## Observed duplicate submissions

Two simultaneous submissions for one address can leave two pending signing IDs, each with opt-in. The [form](../lib/form/doctrine/PetitionSigningForm.class.php) can replace an existing signing found during [validation](../lib/validator/ValidatorUniqueEmail.class.php), as seen in the [sequential retry](retries.md) and history at `2e3e885`. The [petition and email index](architecture.md) permits duplicates. Both requests could pass validation before either saves. Whether both separate links would count is untested. No loss or duplicate confirmation effect was observed with a single link in this configuration. The scenario currently reports duplicate rows without failing.
