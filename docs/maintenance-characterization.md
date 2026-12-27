# Pending signing maintenance

Run `./characterize.ps1 -Scenario maintenance` using the [functional test prerequisites](characterization.md). An organizer publishes an English widget requiring verification. A supporter submits thirteen synthetic identities, then retries one stale pending signing. The scenario drains the real queue and takes both validation links from Mailpit.

The fixture sets UTC creation and update timestamps relative to a single reference second. Only the PHP CLI children for deletion and recall use [the test clock](../test/characterization/maintenance-clock.php) for `time()`. Mail delivery, web requests, database time and recorded wall-clock timestamps continue normally. Both jobs use their default durations and a two-row limit so that three eligible records require multiple batches. This tests bounded processing, not the throughput of the default 1,000-row batch.

## Agreed maintenance rules

Keep the existing deadlines for pending signings. Send one reminder after three days since the last update and delete the pending signing after fourteen days since creation.

For a counted signing, lack of email verification alone triggers neither a reminder nor deletion. Keep the signing counted. The separate [hard bounce policy](local-integrations.md#bounce-handling) still applies.

If a counted participant requests a newsletter subscription, send one reminder after three days only if the opt-in remains unconfirmed. After fourteen days, discard only the outstanding opt-in. Apply these deadlines from the opt-in request, whether submitted with the original signing or as a [later opt-in](retries.md#later-opt-in-decision). Confirmation or withdrawal stops follow-up. Neither expiry nor confirmation changes the participation count.

Both jobs use a shared limit across pending signings and counted choices. The indexed subscription_requested_at column is set on an outstanding request and cleared when approved, withdrawn or discarded. Initial requests for counted signings and later requests use the same deadlines. A reminder updates mailed_at. Expired credentials cannot be extended by a reminder. Confirmation, withdrawal and maintenance lock the same signing row before changing it.

The extended scenario uses both immediate modes. It checks a non-subscriber, a later request, both sides of each deadline, exact boundaries, reminder batches of two, one and zero messages and a stale link after consent removal. Verification, identity, participant count and search terms must survive.

## Expected selection and observed results

[PetitionSigningTable](../lib/model/doctrine/PetitionSigningTable.class.php) compares timestamps strictly. The creation-based query dates back to ae0215e. The [deletion](../lib/task/policatDeletePendingTask.class.php) and [recall](../lib/task/policatRecallPendingTask.class.php) tasks run silently in cron order.

| Case | Result |
| --- | --- |
| Created fourteen days ago plus one, two or three seconds, updated one minute ago | Deleted in batches of two, one and zero. The petition deletion total reached two, three and three. Ten rows survived. |
| Created exactly fourteen days ago or one second more recently | Retained. |
| Updated three days ago plus one, two or three seconds | Queued two, one and zero reminders. Mailpit received one per eligible recipient. |
| Updated exactly three days ago or one second more recently | No reminder. |
| Already reminded four days ago, stale update | No additional reminder. |
| Retried after four days without an update | Same signing and creation date. The resend refreshed the update time and deferred the reminder. |
| Counted after following a link, then aged beyond both cutoffs | Retained without a reminder. |

One pending signing older than fourteen days still accepted its original link before cleanup. A second signing of the same creation age with a recent update was removed, after which its link showed the missing-data page. This demonstrates the effect of deleting the row. It does not establish a general lifetime for validation links or prescribe a retention policy.
