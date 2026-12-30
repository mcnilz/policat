# PoliCAT architecture at 5c64998

Phase 0 inspected the 20 March 2020 snapshot, 603 commits, including 580 under Martin Schnabel. This is a static map. The original developer recalls over 250,000 signings in two weeks and possibly 4 GB of host RAM. Neither figure establishes a throughput target.

## Request and job boundaries

| Entry | Responsibilities | First places to read |
| --- | --- | --- |
| `web/frontend.php` | Site, Guard login, dashboard, campaign and action management, translations, widgets, media, target lists, permissions, reports, exports, tickets, products, orders, tax, bills, quotas and PayPal | `apps/frontend/modules`, `apps/frontend/lib/myUser.class.php` |
| `web/widget.php` | Sessionless embeds, forms, counters, signer lists, confirmation, pledge contacts, API v2 signings and hashes, incoming bounce and block events | `apps/widget/config/routing.yml`, `apps/widget/modules`, `web/js/policat_widget*.js` |
| `symfony` | Shared models and CLI tasks for delivery, cleanup, scheduling, quotas, digests, OpenECI counters, statistics and mailing list export | `crontab`, `lib/task`, `lib/mailer` |

Nginx rewrites select the PHP-FPM entry point before Symfony routing. Check both layers when changing URLs. Both apps load `config/ProjectConfiguration.class.php`, Composer, Doctrine 1 and three tracked plugins. They share forms, validators, models and MySQL. Module presence establishes coverage in source only. External integration availability remains untested.

A `Campaign` groups actions (`Petition`). Each action can have localized `PetitionText` records and multiple `Widget` embeds. Kinds include petitions, email actions, email to lists, pledges and OpenECI. A `PetitionSigning` carries action, campaign, language, widget, copied action state, custom fields and contact data. Waves group repeated targeted participation. Widget data ownership can change who may export subscriptions. See [the lifecycle](security.md).

## Caches and invalidation

The maintainer confirmed the production strategy. Varnish was intended to serve as many cacheable public widget requests as possible without invoking PHP. For requests that reached PHP, Memcached helped minimize MySQL queries. The exact production rules, cache sizes and hit rates remain unknown.

Evaluate these goals separately. Measure how many public widget reads reach PHP, then measure SQL queries per request reaching PHP. Check [counter freshness](verification.md#counter-feedback) alongside both metrics. Local runs without Varnish cannot establish production HTTP cache hit rates.

| Layer | Evidence and consequence |
| --- | --- |
| HTTP | `config/varnish.vcl` strips cookies on selected paths. It is a Varnish 2 fragment. Compose has no Varnish service. `docker/nginx/default.conf` enables widget FastCGI caching with locking, a `$request_uri` key and 10 s validity for 200/301/302. Actual reuse depends on headers and method. |
| Views | Widget `sfNoStorage` avoids session storage. Widget module `cache.yml` enables sign for 3,600 s, signHp inherits the 3,600 s default, text 600 s, outer and page 60 s. Test settings disable caching. `fetchWidget` associates widget, campaign, action, translation and optional store tags. |
| Storage | `config/factories.yml.dist` selects file tagging and `sfViewCacheTagManager`. `docker/config-develop/factories.yml` selects Memcache tagging. The repository also contains `sfViewCacheTagManagerPolicat`. Verify the loaded classes per environment. |
| Doctrine | `sfCacheTaggingPluginConfiguration` installs a result cache proxy, custom query and collection classes and DQL callbacks. The widget query cache uses the proxy with prefix `WI_DQ_`. Frontend uses SQLite `query_cache_fe.sqlite`. `FrontendQueryCache` writes compiled queries with a single upsert to handle [concurrent misses](../.scratch/operational-readiness/issues/02-export-cache.md#resolution). Both query lifetimes are 3,600 s. Check clearing explicitly since frontend attempts `TRUNCATE` on SQLite and catches exceptions (history `a3cd401`). |
| Counts | `Petition::getCount` adds counted rows, API offsets and `addnum`. Outer frame requests 60 s instead of the default 600 s. Email and OpenECI counters can follow other paths. Measure freshness across layers. |

`Widget::getLastHash` uses the last sorted object version across widget, campaign, action and text. The outer frame embeds a versioned sign URL. `isValidLastHash` checks the supplied prefix against the widget ID and configured secret before fetching the widget. It does not compare the current version.

The maintainer confirmed that versioning was designed for Varnish cache busting. After an edit, new embeds use a fresh URL. Visitors who already opened the form should still be able to submit it. A version change alone must not invalidate their form. The usual [submission checks](security.md) still apply.

## Database and performance history

- `config/doctrine/schema.yml` drives generated base classes extending `myDoctrineRecord`, filters, forms and `data/sql/schema.sql`. The snapshot uses InnoDB, `utf8_general_ci` and fixture version 250. It included 250 migration files. The historical workflow in `5c64998:doc/docker-develop.md` covered diff generation, class and SQL rebuild, migration and fixture version updates. Use the [current database baseline and migration workflow](local-development.md#database-baseline) for new changes.
- The signing table has composite indexes for petition/widget counts, country, pending age, language, campaign state, bounce and incremental downloads. The petition/email index is non-unique. Added indexes cost memory and write throughput. The custom MySQL driver quotes `member`, `groups` and `function` (history `935958b`).
- `24db7c3` changed language filtering in `SigningsDownloadForm` from a nested DISTINCT query to grouped scalar IDs and `whereIn`, with configured language order. `0d899cc` added the keyword index alongside the signing ID/keyword primary key in migration 250. Preserve fast validation on later pages.
- `apps/frontend/modules/data/actions` prepares paged downloads. `PetitionSigningTable::updateByDownload` marks rows separately for subscriber and data increments. Compare initial, resumed and repeated downloads under concurrent writes.
- `27879a8` added `USE INDEX` to `signings24Task`. The hint names lack the `_idx` suffix seen in the SQL snapshot. Check the names and run the task on the fresh schema. `MailMessageTable` deliberately requests `id > 0` for an ordered range scan.

The [plan](modernization-plan.md) defines the measurements needed before changing these choices.
