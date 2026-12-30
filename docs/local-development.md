# Local development

Use Git, PowerShell 7 and Docker Desktop with Linux containers. Run from the repository root. Allow space for Docker images, build cache and MySQL. Check Docker's own disk allocation if MySQL reports errno 28 even with free space on Windows. Do not prune unrelated resources.

## First run and dev.ps1 commands

Run these commands in order for a fresh installation. On later starts, use `./dev.ps1 start` to reuse the existing database.

```powershell
./dev.ps1 assets   # Build CSS and JavaScript into web/ using Docker.
./dev.ps1 start    # Generate missing credentials, build and start containers, then check readiness.
./dev.ps1 init     # Create tables, the local admin and demo actions. Requires an empty database.
./dev.ps1 status   # List containers and check readiness. This is the default when you run ./dev.ps1.
./dev.ps1 smoke    # Check both apps, local services, outbound isolation and SMTP delivery to Mailpit.
./dev.ps1 browser  # Run an automated signing and email confirmation test and verify the public count.
```

The first argument selects the action. For example, `./dev.ps1 status` and `./dev.ps1 -Action status` are equivalent. Use the remaining actions as needed.

| Command | Effect |
| --- | --- |
| `./dev.ps1 logs` | Show container states and health check history without request details or application output. |
| `./dev.ps1 clear` | Clear the Symfony cache in the PHP container. |
| `./dev.ps1 mail` | Process one batch of queued mail for delivery to Mailpit. |
| `./dev.ps1 stop` | Stop and remove the containers while keeping the database volume. |
| `./dev.ps1 reset -ConfirmReset` | **Delete the local database and mailbox**, restart the stack and initialize fresh demo data. Without `-ConfirmReset`, the script refuses to reset. |

## Local services and credentials

`./dev.ps1 start` includes the [local telemetry stack](telemetry.md) with a shared budget of twelve traces per minute. Metrics remain active even with a zero trace budget. Use `./dev.ps1 start -NoTelemetry` to disable collection and remove the temporary Grafana stack. A normal start enables it again. The database volume is preserved. Stop and reset discard telemetry history.

After `./dev.ps1 start` and the first `./dev.ps1 init`, open these links on the Docker host. Use `./dev.ps1 status` to check availability. The initializer refuses any existing tables, including a partial installation.

| Service | Open in your browser | Access |
|---|---|---|
| PoliCAT | [Homepage and demo actions](http://127.0.0.1:18080/) | Public, no login |
| PoliCAT administration | [Sign in](http://127.0.0.1:18080/login) · [Dashboard](http://127.0.0.1:18080/admin) · [New action](http://127.0.0.1:18080/action/new) | `admin@example.test` with the generated password from `.local/admin` |
| Widget preview | [Example for widget 1](http://127.0.0.1:18081/1) | No login. Replace `1` with the numeric ID from the widget script URL. The bare port returns 404. |
| Mailpit | [Local inbox](http://127.0.0.1:18025/) | No login. Run `./dev.ps1 mail` to process queued messages. |
| Health check | [Readiness](http://127.0.0.1:18080/ready) | No login. Checks PHP, MySQL, Memcached and Mailpit. |
| Grafana | [Grafana](http://127.0.0.1:13000/) · [Signing](http://127.0.0.1:13000/d/policat-signing) · [Clients](http://127.0.0.1:13000/d/policat-clients) · [Delivery](http://127.0.0.1:13000/d/policat-mail) | Anonymous viewer. Included by default. |

Before sign-in, PoliCAT serves the login form with HTTP 401 on protected pages. Copy the administrator password in a private PowerShell session from the repository root. Disable clipboard history and sync first. Clear the clipboard after pasting.

```powershell
Get-Content -Raw .local/admin | Set-Clipboard
```

### Container storage

The [development overlay](../compose.development.yaml) used by `dev.ps1` makes the root filesystems of PHP, Nginx, Mailpit and Memcached read-only. PHP runs as the image's unprivileged user. The generated Symfony settings and [sampling files](telemetry.md#admission) live on a private 1 MiB tmpfs. Code, configuration templates, seed fixtures and dependencies stay read-only. The smoke check verifies the PHP mounts.

A PHP container stop discards its temporary files, including sessions, rate limits, caches, SQLite query data, generated schema, local action images and CSV work files. Complete downloads before stopping. The database and the generated credentials in `.local/` survive a normal stop. MySQL keeps its named volume. The Grafana bundle retains its own temporary data mount. Neither service is covered by the read-only root check.

Scratch limits are per mount. PHP has 128 MiB each for cache and application data, 64 MiB for temporary files, 32 MiB for local action images and 16 MiB for logs. Keep test data small. The isolated characterization harness uses its own Compose files because its probes edit the disposable application configuration.

### Container access

Only the browser endpoints above are published. Use Docker Compose from the repository root for the standard installation.

| Internal service | Address or command | Access |
|---|---|---|
| MySQL | `docker compose exec mysql mysql -u policat -p policat` | At the prompt paste the password from `.local/database`. Use the clipboard command above with that filename. The database and user are both `policat` on `mysql:3306`. The separate root password is in `.local/root`. |
| PHP | `docker compose exec php php symfony` | Docker access. FastCGI on `php:9000` is for Nginx. |
| Mailpit SMTP | `mail:1025` | No authentication. Local delivery only. |
| Memcached | `memcached:11211` | No authentication. Internal network only. |
| Telemetry | [Grafana Explore](http://127.0.0.1:13000/explore) | Use the viewer to query Prometheus, Loki and Tempo. The Collector accepts OTLP only on loopback inside the shared PHP network namespace. |

Keep `.local/` private. The application seed in `.local/application` is separate from the login and database passwords. Never reuse these values.

### Automated browser check

The browser test builds Chromium in Docker and runs it in the gateway network namespace. It uses port 80 inside that namespace, so links from the automated test are intended for the test browser. A second loopback origin on port 18081 serves the exact generated script tag to a fresh session. The test creates a campaign, an English action and widget, explicitly enables required verification in Settings, checks the pending count and calls the mail worker. It reads only the matching Mailpit message and submits the review form from its validation link. Allow 90 seconds for the public count to change from zero to one. The outer widget cache lifetime is 60 seconds. Each run adds synthetic records. Do not clear caches during the check.

## Manual browser check

Open [New action](http://127.0.0.1:18080/action/new) after login. Enter an action and a new campaign name. Continue to translations, select English and active status, enter the action text, privacy text, confirmation and sharing subjects and bodies. Include `[Confirm](#VALIDATION-URL#)` in the confirmation body. Save and create a widget. Choose Save & view and note the numeric widget ID from the script URL. In action settings enable email verification required to count a signing and save.

Open `http://127.0.0.1:18081/ID` in a private window, substituting the widget ID. This is a separate origin with no dashboard content. Use a unique address under example.test, accept the synthetic privacy terms and sign. Check Participants, run `./dev.ps1 mail`, open the corresponding message in [Mailpit](http://127.0.0.1:18025), follow Confirm, approve the participation on the review page and recheck Participants and the reloaded embed. The test browser has its own temporary page and mailbox links use that browser's loopback port.

## Maintenance

```powershell
./dev.ps1 logs  # service names and health history only
./dev.ps1 clear
./dev.ps1 mail  # one bounded queue pass
docker compose exec -T php composer validate --no-check-publish
docker compose exec -T php composer check-platform-reqs
docker compose build --no-cache php # online audit with the temporary local exception
docker compose stop memcached
./dev.ps1 status # expected failure naming memcached
docker compose start memcached
./dev.ps1 smoke
./dev.ps1 stop
./dev.ps1 start
```

Use `./dev.ps1 reset -ConfirmReset` only to discard the entire local database and mailbox and initialize a fresh instance with the demo campaign. This keeps local credentials and generated assets. Use one active checkout per machine. Rebuild PHP with start after source changes and rerun assets after JS or CSS changes. If a failed first start left a partial MySQL directory, fix the Docker disk allocation before resetting. Avoid raw logs and debug or stress controllers. Never expose this setup publicly.

### Demo campaign

The [homepage](http://127.0.0.1:18080/) uses the open actions feed. Each action has six counted signings to meet the five-signing minimum. The feed selects English widgets. The installer runs `policat:open-actions` once. Local Compose does not run cron. To refresh after edits, run `docker compose exec -T php php symfony policat:open-actions` and allow up to 60 seconds for the page cache to expire.

`./dev.ps1 init` passes `--demo` to the local initializer. The administrator owns **Demo | Stadtgarten · City Garden**. Each of the four actions has an active German and English translation with its own default widget. The list and pledge actions share two fictional council contacts. The pledge asks them to support planting five trees.

The [Doctrine fixtures](../data/demo/garden.yml) include three verified signings per widget, one with a subscription. The petition also has one pending, one blocked and one duplicate signing per language. The [installer helper](../docker/local/demo.php) links the local administrator and default widgets, sets relative dates, generates codes and hashes, and indexes the signings. No mail is queued. The characterization suite omits `--demo` to start without campaigns.

The first start creates random database credentials in ignored .local files. Keep them with the database volume. Stop removes containers and networks and keeps that volume. The mailbox is disposable. Only use synthetic data. Visit [readiness](http://127.0.0.1:18080/ready) and [Mailpit](http://127.0.0.1:18025). The probe exercises FastCGI, SELECT 1, Memcached and Mailpit readiness. Smoke adds a TEST-NET-1 route check and verifies SMTP capture by unique subject. It does not sign a petition.

Docker Desktop did not publish ports on the internal network alone. Only Nginx joins the ingress bridge and removes its default route before listening. NET_ADMIN is confined to this container. Check with `docker compose exec nginx ip route` and `docker compose ps`. Do not attach application services to other networks. See [integration boundaries](local-integrations.md).

## Database baseline

Run `./docker/local/check-database.ps1` after start. This creates two disposable Compose projects, compares installations and destroys only those projects. It checks generated table, foreign key and explicit index names, roles, administrator state and languages. It excludes credentials and generated language object versions. It checks the demo translations, widgets, contacts, pledge texts and indexed signing states, checks all four open actions, ages two counted signings per widget beyond 24 hours, runs `policat:signings24`, requires two recent signings for the petition and one per widget, copies a disposable Version5 migration into each PHP container and runs doctrine:migrate twice. It checks automatic version tracking, column and data changes, identical dumps after the second run and a byte-equivalent full dump after restoring version 4. Dumps stay inside the disposable database containers.

MySQL 8.4.13 used utf8mb4 and utf8mb4_0900_ai_ci as database defaults. Generated tables retain the schema's utf8 (utf8mb3) and utf8_general_ci. SQL mode was ONLY_FULL_GROUP_BY, STRICT_TRANS_TABLES, NO_ZERO_IN_DATE, NO_ZERO_DATE, ERROR_FOR_DIVISION_BY_ZERO and NO_ENGINE_SUBSTITUTION. Doctrine generated 68 tables, 665 columns, 248 indexes and 114 foreign keys from tracked models, quoting member and groups. MySQL accepted the statistics task's unambiguous index prefixes for signing_petition_count_index2_idx and signing_widget_count_index3_idx. Version 0 was the Epic 4 baseline. Version 1 adds a nullable subscription request timestamp and a deadline index. Version 2 adds indexed delivery state for queued mail. Version 3 links queued mail to participation and records suppression keys. Version 4 adds expiry and exact file membership. Fresh installations load version 4 directly. The [pre-consolidation reference](../.scratch/legacy-removal/issues/10-verify-clean-installation.md#resolution) records the version 250 schema and seed fingerprint. Do not replay old migrations or load historical user profiles.

Strict SQL required a language-only projection for top languages, distinct language choices and removal of an unused activity sort from the widget user ID set. User records are loaded separately. New widgets inherit the translation subject through an empty override. No performance comparison is implied.

To check the historical Epic 4 fingerprint at that revision on the same MySQL 8.4.13 build and SQL modes, run the following command. The fingerprint includes the server version, SQL modes, database defaults, columns, key mappings and rules, indexes, table collations, languages, permission names and administrator flags. The check verifies the version row and role assignments separately. A server update can change this fingerprint without a schema change.

```powershell
./docker/local/check-database.ps1 -ExpectedFingerprint ADEBB265DC7F6CB4D506FE36D382F29EB94D21BDFC91F5C97A1BCC0736C670B8
```

Version 1 has one additional column and one additional index. Two fresh installations produced schema and seed fingerprint `C3A9547AAE31534F8F7529AD3F1F96C2371B2089E203D23E5D734CB841172E1E`. The Version1 migration from the preceding installation ran once and then reported no work. The original dump matched after restoration.

### Adding the next migration

The clean installation builds SQL from tracked Doctrine models and loads the role, language and version fixtures. It never replays migrations. The old chain is available at `ccc3839:lib/migration/doctrine`. Version 0 deliberately has no migration class. Version1 adds the consent request clock. Version2 adds delivery state. Version3 adds participation links and mail suppression. Drain due and retryable mail before applying Version3 because older entries lack participation links. Restore a backup into an empty database so tables created after the backup do not survive. Version4 expires old download files without membership evidence. The next change is Version5.

1. Start an isolated instance of the previous revision and initialize it once. Keep a local dump. Change `config/doctrine/schema.yml` in a disposable checkout. Rebuild the PHP image with `./dev.ps1 start` so it contains the new schema and the previous models.
2. Run `docker compose exec -T php sh -ec 'cp -R /app /tmp/next && cd /tmp/next && php symfony cc && php symfony doctrine:generate-migrations-diff --application=frontend --env=prod && php symfony doctrine:build --all-classes --sql'` once in a fresh container. Use `docker compose cp php:/tmp/next/lib/migration/doctrine/. lib/migration/doctrine/` to retrieve the migration. Copy the reviewed migration, affected generated classes and `data/sql/schema.sql` back to the checkout. The development image copies source at build time.
3. Review both schema and data effects. Name the next file `lib/migration/doctrine/<timestamp>_version5.php` with class `Version5`. MySQL commits DDL implicitly. The [disposable example](../docker/local/1800000000_version5.php) resumes the PDO transaction in postUp before updating data. Always keep an independent backup for restoration.
4. Rebuild the image, preserve the previous test database and run `docker compose exec -T php php symfony doctrine:migrate --application=frontend --env=prod`. Verify version and contents and repeat for a no-op. Update `data/fixtures/fixtures.yml`, expected database checks and the disposable probe to the next unused version. Compare a fresh install to the migrated instance, test restoration and repeat the functional suite.

## Asset baseline

```powershell
docker build -f docker/local/assets.Dockerfile --output type=local,dest=web .

function Get-AssetManifest {
    $dir = Join-Path .local ([guid]::NewGuid().ToString('N'))
    docker build --no-cache -f docker/local/assets.Dockerfile --output "type=local,dest=$dir" .
    if ($LASTEXITCODE) { throw 'Asset build failed' }
    Get-ChildItem $dir -File -Recurse | ForEach-Object {
        "$([IO.Path]::GetRelativePath((Resolve-Path $dir).Path, $_.FullName)) $((Get-FileHash $_.FullName).Hash)"
    }
}
Compare-Object (Get-AssetManifest) (Get-AssetManifest) # expect no differences
```

Use the digest-pinned Node 24 Linux amd64 build image. npm ci verifies the v3 lock with lifecycle scripts disabled. The builder checks standalone Dart Sass by SHA-256 before extraction. No separate browser archives remain. Build into a fresh output directory to avoid retaining old files when comparing revisions. It runs docker/local/assets.mjs offline. The build-assets shell entry point invokes the same Dockerfile. See [frontend build evidence](frontend-build.md) for updates, audits and comparisons.

## Supported PHP runtime

The local image uses PHP 8.5 and Composer 2. Both applications and the CLI install from the repository root `composer.json` and `composer.lock`. The image validates the manifest for a project, installs the lock, checks the installed platform requirements and audits the lock. The old PHP 7.2 deployment recipe and separate trial builds are available in the pre-Epic 3 revision `6d7121c`.

The local build prints the audit and temporarily accepts only the [three known validator findings on 3.2.6](../.scratch/operational-readiness/issues/01-mail-validator.md). Use only isolated synthetic tests and Mailpit. Keep the unfiltered Composer audit mandatory before release. Test the exception with `php test/telemetry/audit.php`.

To repeat the PHP build independently of the running development stack, run

```powershell
docker build --no-cache --progress plain -f docker/local/Dockerfile .
```

## Historical runtime comparison

Epic 1 used Windows with Git 2.56.1, PowerShell 7.7.0, Docker Desktop CLI 4.103.0, Engine 29.10.2, Compose 5.8.1, Mailpit 1.27.11 and Chromium 159. Its local image installed `docker/local/trial.json` with its adjacent lock, while the repository root lock was the PHP 7.2 comparator. Composer validate warned about missing package metadata. PHP 8.5 reported deprecations for Doctrine SQLite callbacks, implicit nullable parameters, casts and null offsets. Run the following commands at `6d7121c` for the original build recipes. The initial application boot observations below were made against `d3fb3c0`.

```powershell
docker build --progress plain -f docker/local/historical.Dockerfile .
docker build --target runtime -t policat-trial-base -f docker/local/Dockerfile .
docker build --progress plain -t policat-trial -f docker/local/trial.Dockerfile .
foreach ($entry in 'symfony','web/frontend.php','web/widget.php') {
    docker run --rm --network none policat-trial php $entry
}
```

Historical PHP 7.2.26 with Composer 2.11.4 stopped before install. Locked audit failed with 19 advisories across Dompdf, SVG library, CSS parser and SwiftMailer. Administration, widget and CLI all blocked at this gate. Do not run that stack.

PHP 8.5.14 with Composer 2.11.4 resolved FriendsOfSymfony1 Symfony 1.5.27, Doctrine 1.4.7 and SwiftMailer 6.4.3 without the old alias. Dompdf 3.1.6, HTMLPurifier 4.19.1, Markdown 2.0.0 and InlineStyle 1.2.7 resolved without conflict. Omitted payment and profiler SDKs. Audit and platform checks passed. CLI includes mbstring, iconv, PDO MySQL and SQLite, curl, intl, Memcached, DOM, SimpleXML, XML, GD, OpenSSL, zip and zlib. Symfony printed CLI usage. At d3fb3c0 both frontend and widget separately failed parsing settings.yml before any database connection. Deprecated E_STRICT produced extra output in embedded PHP. Use E_ALL, update the culture path and test local settings, task discovery and caches with the new lock. Prefer this runtime. Full plugin compatibility, mail rendering, payment removal and regression coverage remain outside this trial.
