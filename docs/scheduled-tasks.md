# Scheduled tasks

The [repository crontab](../crontab) defines the schedule for the [Symfony CLI tasks](../lib/task/). Commands on the same line run in sequence. The [local Compose stack](../docker-compose.yml) has no cron service.

## Running a task locally

Follow [local setup](local-development.md) first. Use a disposable database, synthetic data and Mailpit. Keep external providers disabled. Run only the task needed for the scenario from the repository root.

```powershell
./dev.ps1 mail  # One queue pass to Mailpit
docker compose exec -T php php symfony policat:signings24  # Refresh rolling counts
```

For another task, replace `policat:signings24` with the command and options from the table. These commands change data. In particular, cleanup can delete signings and files, and quota checks can create renewal orders.

## Schedule

| When | Symfony task and scheduled options | Effect |
| --- | --- | --- |
| Every minute | `policat:deletion-notices --limit=100` | Groups deletion notices by owner and follows up on overdue tasks before the mail worker runs. |
| Every minute | `policat:send-emails` | Processes due messages and retries from the [mail queue](security.md). The local mail shortcut sets `--repeats=1`. |
| Every 5 minutes | `policat:expire-downloads --limit=1000` | Removes up to 1,000 expired download files per run. |
| Every 10 minutes | `policat:geo-cron-loop` | Calls `policat:geo-cron` to process [targeted waves](waves.md), checking a 50-second deadline between calls. |
| Every 10 minutes | `policat:send-digest-email` | Groups pending pledge messages by action and contact and queues digests when count or wait thresholds are met. |
| Every 10 minutes | `policat:open-actions` | Refreshes the cached list of open actions for the home page. |
| Every 20 minutes | `policat:delete-pending --limit=1000 --silent=1` | After 14 days, deletes pending signings or withdraws unconfirmed subscriptions on counted signings. |
| Every 20 minutes | `policat:recall-pending --limit=1000 --silent=1` | After cleanup, checks requests older than three days and queues reminders for eligible requests with valid links. |
| Hourly at :01 | `policat:action-schedule --utc-hour=00 --silent=1` | Only during the midnight UTC hour, saves actions starting today or ending today or tomorrow to refresh caches. |
| Hourly at :01 | `policat:quota-check` | Checks active campaign quotas and eligible subscription renewals when billing is enabled. The UTC hour filter applies only to the preceding task. |
| Hourly at :40 | `policat:mailexport -v 1` | Processes pending newsletter contacts for [configured providers](local-integrations.md#newsletter-export-providers). |
| Hourly at :50 | `policat:signings24` | Recalculates counted signings created in the last 24 hours for each action and widget. |

Each [pending request task](../lib/util/PendingRequests.class.php) shares its own batch limit across signings and subscription requests. See [pending signing maintenance](maintenance-characterization.md) for the test scenario.
