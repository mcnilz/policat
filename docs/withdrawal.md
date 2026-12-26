# Unsubscribe and delete a signing

Run `./characterize.ps1 -Scenario withdrawal` with the [functional test prerequisites](characterization.md). Allow up to 90 seconds per public counter refresh. The runner reports its Git revision. The scenario starts from an empty petition requiring verification. The fixture enables subscriber downloads and thank-you mail, sets the administrator as campaign data owner and configures both mail templates.

Three supporters opt in through separate embedded forms and confirm using Mailpit messages. One uses the unsubscribe link from the thank-you message. A second uses the deletion link from the verification message. The third takes no further action. Two thank-you messages deliberately remain queued until both operations and their replays finish.

## Observations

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

These checks describe current behavior. Whether queued mail should be cancelled, earlier files revoked and identity retained for owner follow-up remains open. Ticket closure, file expiry, external copies and backups were outside this run.
