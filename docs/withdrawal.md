# Unsubscribe and delete a signing

Run `./characterize.ps1 -Scenario withdrawal` with the [functional test prerequisites](characterization.md). Allow up to 90 seconds per public counter refresh. The runner reports its Git revision. The scenario starts from an empty petition requiring verification. The fixture enables subscriber downloads and thank-you mail, sets the administrator as campaign data owner and configures both mail templates.

Three supporters opt in through separate embedded forms and confirm using Mailpit messages. One uses the unsubscribe link from the thank-you message. A second uses the deletion link from the verification message. The third takes no further action. Two thank-you messages initially remain queued. Deletion cancels one during retry delay.

## Epic 6 link behavior

The [supporter link controls](security.md#supporter-links-in-epic-6) now apply. The test checks HEAD, GET, missing form proof and swapped purposes before approving each operation. Replays show the generic unavailable page. The original file and mail observations below remain separate release checks.

### Owner follow-up

Two concurrent protected requests and a replay for each purpose left two counted signings, six keywords, one current subscriber and one deletion ticket. The dashboard displayed only the deleted address as the identifier and instructed the owner to clean up external copies. The unrelated account could neither see the task in its feed nor close it. The owner closed it through the dashboard and the ticket row disappeared.

The generic first notice uses the configured installation URL plus the dashboard path. Set the global mail sender and site URL before use. If no global sender is available the notice uses the widget sender, subject to normal mail policy. The deletion replaced the pending thank-you message with an owner notification. Exactly one notice reached the intended owner in Mailpit, without the supporter name or address. This confirms acceptance for the new path. It does not isolate the historical transport failure. See [deletion task maintenance](#deletion-task-maintenance) for grouping and retention.

The original file still returned both withdrawn addresses and the worker still delivered the deleted signing's queued thank-you message. These are release blockers.

## Historical observations

| Stage | Public count | Verified and searchable | Search terms | Fresh subscriber CSV | Deletion tickets | Queued messages |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| After confirmations | 3 | 3 | 9 | 3 | 0 | 2 |
| Unsubscribe twice | 3 | 3 | 9 | 2 | 0 | 2 |
| Delete twice | 2 | 2 | 6 | 1 | 1 | 3 |

Unsubscribe returned success twice. Only the subscription flag changed among the observed participation fields. Deletion returned success once, then a missing-data page, both with HTTP 200. The signing and its search terms disappeared. The control remained verified, counted, searchable and present in every new subscriber download.

## Privacy findings and open decisions

- The original subscriber file remained available to the same authenticated owner with all three records after each request. Earlier mail also remained in the local sink.
- The worker delivered the queued thank-you message to the deleted signing's address. The ticket retained the deleted supporter's name and email for the campaign data owner.
- **Possible delivery failure.** Deletion added one queue entry. After the worker drained all three entries, Mailpit held six messages (three confirmation and three thank-you), with no owner notification during the ten-second observation window. [Ticket::notifyAdmin](../lib/model/doctrine/Ticket.class.php) attempts notification. [The spool](../lib/mailer/policatDoctrineSpool.class.php) deletes before sending and catches delivery exceptions. This run does not establish a cause. The scenario reports missing delivery separately and checks recipient and multiplicity if delivery succeeds.
- Both links act on GET and use the same deletion code. See `executeUnsubscribe` and `executeDelete` in the [widget controller](../apps/widget/modules/widget/actions/actions.class.php), and the history of the unsubscribe link (`a76e5b9`) and deletion ticket (`60f870f`).

## Export retention decision

Delete server-side export files after 24 hours. Unsubscribe or deletion must immediately invalidate affected exports, even within that window. Deny further access through existing links and allow fresh exports under current permissions. Preserve incremental download history separately. Whether a production cleanup job existed is unknown.

Epic 6 should verify revoked and unaffected downloads, repeated requests, the 24-hour boundary and incremental exports. The original run did not cover file expiry, ticket closure, external copies or backups.

## Deletion ticket follow-up

Commit `60f870f` (#161) introduced a task for the data owner. The maintainer confirmed the purpose described in the [ticket text](../lib/model/doctrine/TicketTable.class.php#L148). The owner needs to remove the supporter's data from existing exports, downloads and mailing lists outside PoliCAT.

Keep only the supporter's email address as an identifier in the ticket. Omit the name. Preserve the [close handler](../apps/frontend/modules/ticket/actions/actions.class.php#L216) that deletes the ticket. Send the owner a generic notice linking to the authenticated dashboard. Include no personal data in the subject, body or link. The [current notification code](../lib/model/doctrine/Ticket.class.php#L36) includes the ticket text. Delivery was not observed in the test.

In Epic 6, verify the ticket contents, removal on closure and delivery of a notice without personal data.

The [optional duplicate check](../lib/model/doctrine/TicketTable.class.php#L223) prevents creation of a matching open ticket before notification. It defaults to off and the [deletion path](../apps/widget/modules/widget/actions/actions.class.php#L582) does not enable it. [Pledge digests](../lib/task/geoCronTask.class.php#L126) group target emails separately. Neither mechanism explains a missing notice after a ticket was created. Trace the queued message through transport acceptance before attributing the failure to suppression.

## Deletion notification schedule

Create a separate ticket immediately for each deletion request. Notify the responsible data owner immediately about the first ticket. Group further tickets for that owner during the next 24 hours and send one summary at the end of the window only if additional tickets arrived. Keep each ticket visible in the dashboard from creation. Both notices must omit personal data.

Verify that a second owner receives an independent immediate notice, a single ticket produces no summary, and additional tickets do not postpone the first owner's deadline.

## Unresolved deletion tickets

Configure these deadlines centrally in the administration backend. The defaults below run from the creation of each ticket, independently of notification batching.

| Ticket age | Action while unresolved |
| --- | --- |
| 7 days | Remind the data owner. |
| 14 days | Remind the data owner again. |
| 21 days | Escalate to the platform administrator without disclosing personal data. |
| 30 days | Remove all personal data from the ticket, including the email address. Retain the unresolved, escalated status. |

Keep personal data out of all reminders. Closing the ticket deletes it and stops follow-up. Verify that repeated maintenance runs do not duplicate reminders and that removal of identifying data does not mark the request as fulfilled.

## Deletion task maintenance

Use **Deletion task deadlines** under administration to change the four day offsets in increasing order. The defaults above apply from each task's own UTC creation time. The minute job `php symfony policat:deletion-notices --limit=100` checks up to 100 due owner windows and 100 due tasks. The fixed 24-hour owner window is independent of task deadlines and survives closure of the first ticket. The owner row serializes creation of a new window. Each window contains only a deadline, widget reference and additional-notices flag.

The job locks and rechecks each open ticket. A late pass advances directly to the applicable stage to avoid sending obsolete reminders. Active platform super administrators receive generic escalations. The dashboard retains an unresolved escalated task after the address is cleared. Closing removes the task. Repeated passes at the same deadline do not send duplicates. The isolated `deletion-notices` scenario exercises default and changed deadlines, independent owners and closure.

## Mail cancellation decision

Deleting a signing cancels all unsent messages for that participation, including confirmations, reminders, thank-you messages and action emails to target recipients. This includes confirmed actions awaiting a [scheduled wave](waves.md) and messages already in the mail queue. Preserve the separate deletion ticket notification to the data owner.

Unsubscribing alone cancels only outstanding newsletter-related messages. Keep the signing and its other deliveries intact. Test both operations twice, before scheduling and after queuing, with an unaffected signing as a control.
