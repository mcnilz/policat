# PHP 8.5 and export verification

For current installation and audit requirements, see [the supported PHP runtime](local-development.md#supported-php-runtime). The local build permits three known email validator advisories. This exception blocks release. Fresh installations use [schema version 4](local-development.md#database-baseline).

The commands below show how to repeat the checks. The recorded results and fixture counts describe Epic 3. For today's expected behavior, see [full downloads](export-characterization.md), [increments](incremental-exports.md) and [access checks](access-characterization.md).

The [Epic 3 spec](../.scratch/php-modernization/spec.md) defines the supported runtime and export requirements. Revision `6d7121c` preserves the old PHP 7.2 recipe, the PHP 8.5 trial lock and the original export characterizations. The runtime promotion in `eca9065` moved the tested manifest and lock to the root without changing package versions. The application PHP changes in `a141685` repair download creation and CSV rendering. The follow-up in `93b66a5` strengthens the export and locale checks.

## Reproduce the installation

Use the [local development prerequisites](local-development.md) and a clean checkout. Build the PHP image independently, without a layer cache.

```powershell
docker build --no-cache --progress plain -f docker/local/Dockerfile -t policat-php-check .
docker run --rm --network none policat-php-check php -m
docker run --rm --network none policat-php-check php-fpm -i
docker run --rm --network none policat-php-check php symfony list --xml
```

The Epic 3 build validated a project manifest, installed its 19 locked packages, passed `composer check-platform-reqs` and reported no advisories from `composer audit --locked`. The installed lock matched the checkout. The run used PHP 8.5.14, Composer 2.11.4, MySQL 8.4.13 and Docker Engine 29.10.2. The lock includes Symfony 1.5.27, Doctrine 1.4.7 and SwiftMailer 6.4.3 from FriendsOfSymfony1. CLI and FPM both reported the extensions used by the local workflow, including mbstring, iconv, PDO MySQL and SQLite, curl, intl, Memcached, DOM, SimpleXML, GD and zip.

Run the [local setup and browser check](local-development.md) in a disposable checkout with synthetic data. Use the [database check](local-development.md#database-baseline) to compare tables, foreign keys and indexes. For the regeneration comparison, run the following in the disposable Compose project after it starts. Root access is confined to the container so the generator can update the image's root-owned model directory.

```powershell
docker compose exec -T php php symfony doctrine:build-sql
docker compose exec -T php sha256sum data/sql/schema.sql
docker compose exec -T -u root php sh -ec 'php symfony doctrine:build-model && chown -R www-data:www-data cache data'
docker compose exec -T php php symfony doctrine:build-sql
docker compose exec -T php sha256sum data/sql/schema.sql
```

Use the same Compose project for setup, smoke, the browser check and its reset. Keep the regenerated code inside the disposable container. The generator reads `config/doctrine/schema.yml` and the plugin schemas with the project model builder configuration. In the Epic 3 comparison, the inspected `BasePetition` differences came from generated timestamp annotations and default package and author metadata. The generated SQL matched byte for byte. The browser saved an action and a widget on that schema and read them back through administration and the embed. Schema version 250 had 65 tables and 114 foreign keys. Strict SQL modes, table names, indexes and foreign keys matched across the two installations. The 24-hour task reported one counted signing for the seeded action and its widget. Cache clearing removed warmed files, and a login request populated the cache again.

In Epic 3 the PayPal controller still imported the former SDK and the optional profiler entry points depended on a configuration flag. Epic 4 removed both integrations. See [integration boundaries](local-integrations.md). The Epic 3 smoke check confirmed delivery to Mailpit and no external application route.

The completed checks removed their disposable containers, networks and volumes. All 15 unrelated Docker volumes remained present.

## Reproduce the functional checks

Run the twelve commands listed in the [characterization suite](characterization-baseline.md#reproduce). Each starts an isolated project with synthetic fixtures and a local mail sink. Use strict MySQL for `access`, `exports` and `increments`. Eleven scenarios passed in the clean-checkout run at `a141685`. The corrected increment scenario and the strengthened access, export and localization checks passed with the follow-up from `93b66a5`.

| Scope | Participants | Subscribers |
| --- | ---: | ---: |
| North campaign | 14 | 3 |
| Park action | 12 | 2 |
| Each independent Park widget | 4 | 2 |
| South campaign | 3 | 2 |

The full-export checks compared CSV headers, row widths, identity multiplicities, widget IDs, counted status, verification and address fields. Counted unverified opt-ins appeared only in their data owner's subscriber file. Pending signings stayed out. Participant files omitted raw email and street addresses. The limited member's subscriber request returned a participant file. Each exported participant hash verified against its synthetic fixture address.

The access scenario used six Guard sessions and 84 cases. The 16 browser downloads matched the bytes retrieved directly. The five other accounts were denied preparation and retrieval, with database and file digests checked around the denials. The full-export scenario also tried processing each file before its owner prepared it.

Park's participant increments were 12 and 2, and its subscriber increments were 2 and 1. Both histories reported zero immediately after a download. Taking subscribers first after the additions preserved both participant rows. Within each scope the disjoint increments reconciled with the full file at the same cutoff. One referral display changed only its full-file row and reopened mail export. CSV availability stayed at zero.

English and German forms rendered through a separate host, including localized country names and Kosovo. The compatibility probe also checked Malagasy country data, FormExtra rendering and date interval validation. Signing stayed pending until Mailpit confirmation, and the warmed widget reached one participant within the existing refresh window. Dashboard search and durable signing state matched the expected result.

## Failed attempts

- The first strict export run at `6d7121c` reproduced nine creation errors and two campaign preparation errors. Doctrine builds the insert with placeholders, then binds the values through PDO. In the participant case, the Boolean false value bound as a string became an empty value for the integer subscriber column. Strict MySQL rejected it with error 1366. The separately authorized campaign subscriber preparations reached the CSV writer, which dereferenced a missing action. The stricter regression failed on both errors before the application fix.
- The first integrated test run and a targeted repeat failed after the participant increment began reconciling against the full file. Those versions compared the entire rows across separate exports. The corrected test validates the required fields in each file and compares the sets and multiplicities of fixture identities. The strict repeat passed for both scopes.
- The first clean-install rehearsal stopped while checking cache repopulation because the probe expected HTTP 200 on the unauthenticated Guard login response. The repeat checked the rendered form as well as the expected Guard response and verified cache repopulation on both installations.

## Remaining observations

- Epic 3 Composer validation reported missing license metadata in the manifest. That revision's dependency audit found no advisories. PHP 8.5's noncanonical cast warning and the implicit CSV escape warning were removed in the touched CSV writer. The fallback email hash could warn about its legacy salt option. Its CSV values verified against the synthetic records. Further compatibility observations are recorded in the [historical runtime comparison](local-development.md#historical-runtime-comparison).
- Epic 5 [fixed the German privacy label fallback](../.scratch/frontend-modernization/issues/13-privacy-labels.md#resolution). The [localization checks](localization.md#widget-defaults-and-site-setup) cover inherited, custom and cleared labels. See the [Epic 6 follow-up](modernization-plan.md#epic-2-findings-to-address) for consent, concurrency, withdrawal and mail.
- The Epic 3 fixtures left `bounce_error` and `bounce_related_to` empty, masking a column swap introduced in `03920e7`. [Epic 6 ticket 18](../.scratch/security-privacy/issues/18-subscriber-exports.md#resolution) corrected the [CSV writer](../lib/model/doctrine/Download.class.php). The [export assertions](../test/characterization/export-helpers.cjs) now check distinct values by column name.
