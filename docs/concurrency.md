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

## Suspected defect

Two simultaneous submissions for one address can leave two pending signing IDs, each with opt-in. The [form](../lib/form/doctrine/PetitionSigningForm.class.php) can replace an existing signing found during [validation](../lib/validator/ValidatorUniqueEmail.class.php), as seen in the [sequential retry](retries.md) and history at `2e3e885`. The [petition and email index](architecture.md) permits duplicates. Both requests could pass validation before either saves. Whether both separate links would count is untested. No loss or duplicate confirmation effect was observed with a single link in this configuration. The scenario reports duplicate rows without requiring them, pending a product decision.
