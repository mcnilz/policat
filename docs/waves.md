# Targeted actions and waves

Run `./characterize.ps1 -Scenario waves` using the [isolated functional runner](characterization.md). Revision 528bba7 exercised the following sequence separately for email-to-list and pledge actions. Both use contact selection and waves according to `Petition::isGeoKind()`. A regular email action has a fixed recipient list and sends at confirmation without a selector or wave. Petitions have no target recipients. OpenECI uses an external referral flow, disabled here.

The organizer creates two English actions and widgets with required verification. A fixture sets each action kind and its own list of two synthetic contacts. A fresh supporter session posts to the public widget URL with a direct recipient selection. This exercises server-side matching. The picker UI remains untested. Pledge digests and billing are off. Mailpit is the only delivery destination.

| Supporter or worker action | Signing and durable effects per action | Mailpit change |
| --- | --- | --- |
| Select a nonexistent contact or malformed identifier | Zero rows, contacts and waves | None |
| Select the first contact | One pending signing, one pending wave and one contact link | One confirmation after the mail worker |
| Follow the received link | One counted and verified signing, first wave scheduled | None |
| Run the geo worker, then the mail worker | First wave sent, schedule cleared | One message to the first contact |
| Select the same contact again | Same signing and sent wave, no scheduled work | No mail |
| Select the first and second contacts together | Same counted and verified signing, second wave pending, two links | One confirmation after the mail worker |
| Confirm and run both workers | Second wave scheduled then sent, both contacts still linked | One message to the second contact |
| Repeat the second selection | One counted signing, two sent waves, no scheduled work | No mail |

The fixture moves only the scheduled signing's update time back three minutes to pass the geo worker's two-minute delay. The run checks stored participation counts, contact identities by wave, schedule, sent markers, quota, queue and cumulative Mailpit recipients at each step. The campaign balance and signing charges never changed. Across both actions the sink received four distinct target deliveries, four wave confirmations and one standalone newsletter confirmation. No target was missed or received a duplicate.

## Repeat recipient selection

The maintainer confirmed that an email-to-list or pledge submission should trigger a new wave confirmation only when it adds at least one new recipient. Silently ignore a selection consisting entirely of previously contacted recipients. For a mixed selection, send one confirmation to the supporter and deliver only to the new recipients after confirmation. Keep one counted participation across waves.

The [historical scenario](../.scratch/characterization-tests/issues/05-characterize-targeted-actions-and-waves.md) tolerated extra supporter confirmations. Epic 6 rejects redundant confirmation mail and exercises a mixed selection, earlier links, concurrent approvals and replay for both action types. An empty contact selector means all contacts in the list widget. The pledge widget submits comma-separated IDs. The second list wave carries an explicit new subscription choice. Only that wave can approve the choice. Requesting a subscription on an already sent pledge selection produces a separate approval without another delivery.
