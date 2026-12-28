# Dependency and local development assessment

For the implemented Docker Desktop workflow and measured runtime results see [local development](local-development.md). The following assessment describes the historical checkout.

Checked on 26 December 2026 against `5c64998`, the lockfiles, upstream package metadata and selected tagged sources. **PHP 8.5 is a viable target for a compatibility trial.** No dependency graph has been resolved or audited and no application boot has been demonstrated.

## Composer and PHP

Candidates below are conditional on keeping the calling feature. Prefer removing an unused integration over porting its SDK. No historical queue, database or external client needs migration.

`composer.json` requires `7.2.*`. Even with that changed, locked Doctrine Lexer 1.2.0, Dompdf 0.8.5 and CSS Selector 5.0.5 exclude PHP 8. Keep `lib/vendor` as the installation directory. The old lock pins two development branches to commits.

| Locked dependency | Candidate checked | Decision and verification |
| --- | --- | --- |
| [lexpress/symfony1](https://packagist.org/packages/lexpress/symfony1) 1.5.11 | [friendsofsymfony1/symfony1 1.5.27](https://packagist.org/packages/friendsofsymfony1/symfony1) | Abandoned predecessor. Successor advertises 8.5 and requires PHP `^7.4 \|\| ^8.1` and mbstring. Its [autoload file](https://github.com/FriendsOfSymfony1/symfony1/blob/v1.5.27/autoload.php) registers sfCoreAutoload. Check the project's second registration and plugin discovery. |
| [lexpress/doctrine1](https://packagist.org/packages/lexpress/doctrine1) dev-master `d6c2c675` | [friendsofsymfony1/doctrine1 1.4.7](https://packagist.org/packages/friendsofsymfony1/doctrine1) | Lock already points to FriendsOfSymfony1 on GitHub. New package permits PHP `^7.4 \|\| ^8.0` and documents 8.5 tests. Check `Doctrine extends Doctrine_Core`, DQL callbacks, hydration, generated classes and migrations. |
| swiftmailer/swiftmailer 6.2.3 aliased as 5.2.1 | [friendsofsymfony1/swiftmailer 6.4.3](https://packagist.org/packages/friendsofsymfony1/swiftmailer) | Old Symfony requires `~5.2`. New Symfony requires the fork at `^5.4.16 \|\| ^6.2.5`. The fork replaces original `^6.3`, excluding the current pin. Remove the old requirement and alias together in the trial. Resolve one 6.x implementation and exercise custom transports and existing queued messages. |
| dompdf/dompdf 0.8.5 | [3.1.6](https://packagist.org/packages/dompdf/dompdf) | Compare invoice PDFs, fonts, encoding and resource access. |
| ezyang/htmlpurifier 4.12.0 and michelf/php-markdown 1.9.0 | [4.19.1](https://packagist.org/packages/ezyang/htmlpurifier) and [2.0.0](https://packagist.org/packages/michelf/php-markdown) | Compare allowed HTML, links, escaping and localized mail output. |
| [inlinestyle/inlinestyle](https://packagist.org/packages/inlinestyle/inlinestyle) 1.2.7 | [pelago/emogrifier 8.3.0](https://packagist.org/packages/pelago/emogrifier) | Old release from 2015. Test existing calls with resolved CSS Selector first. Compare rendered fixtures before changing APIs. |
| [paypal/rest-api-sdk-php](https://packagist.org/packages/paypal/rest-api-sdk-php) 1.14.0 | [paypal/paypal-server-sdk 2.4.0](https://packagist.org/packages/paypal/paypal-server-sdk) | Abandoned. Map order, callback and cancellation contracts before any replacement. Keep offline locally. |
| lox/xhprof dev-master `c64571f8` | Optional profiling | Trace `UtilXhprof` and XHGui hooks. Keep profiling outside the required runtime. |

Use a patched [supported PHP branch](https://www.php.net/supported-versions.php). Check mbstring, iconv, PDO, zlib, pdo_mysql, pdo_sqlite, DOM/libxml and cURL in CLI and FPM. Check intl for localized country names and either Memcache or Memcached with the shim for Memcache configurations. Confirm the full set with Composer platform checks and workflow tests.

## Tracked dependencies and overrides

`git ls-files plugins` finds 152 files despite `.gitignore`. All three plugin directories entered in `ae0215e` with MIT-style LICENSE files. No later plugin commits appear in this history. Import-time differences require upstream comparison. Preserve notices, including the shim's own license.

- `sfCacheTaggingPlugin` overrides Doctrine query execution, collections and listeners. Compare `lib/vendor/Doctrine/Query/Cachetaggable.php` inside the plugin with [Doctrine Query Abstract](https://github.com/FriendsOfSymfony1/doctrine1/blob/v1.4.7/lib/Doctrine/Query/Abstract.php). Check cache hits, misses, tags and invalidation on save, delete and DQL. No clear maintained package surfaced in the Packagist name search.
- `sfDoctrineGuardPlugin` reports 1.0.4. A [Guard package](https://packagist.org/packages/james-and-james-fulfilment/sf-doctrine-guard-plugin) has a 2021 development snapshot. Verify session, credential and password overrides in app code before considering it. [FormExtra](https://packagist.org/packages/symfony-plugins/sf-form-extra-plugin) is marked abandoned. Load and render its actual widgets and validators on 8.5. No equivalent maintained replacement was established.
- `lib/i18n/sfCultureInfo.class.php` and the tracked `web/sf` symlink hard-code `lexpress/symfony1`. Preserve extra countries and Malagasy support (`7707e2f`). Check Windows symlink handling. Retain the Memcache shim, custom MySQL driver, cache manager and mail classes until tested.
- The Facebook module references `lib/vendor/facebook/Facebook.class.php` outside the declared graph. Confirm integration scope. Use offline substitutes for OpenECI, Rapidmail, payment and mail providers.

## Assets

Epic 5 replaced the historical setup below. Use the [current asset build](frontend-build.md#rebuilding-the-current-assets) with the v3 lock, Node 24, standalone Dart Sass and separate jQuery entry points. The following inventory describes Phase 0 only.

The v1 npm lock agrees with the briefing's version table. Grunt 1.0.4 builds JS, Less and Sass. `signSuccess.php` loads jQuery 1.10.2. Frontend and pledge contact use the misleading `jquery-3.1.min.js` filename for locked 3.4.1. Preserve these separate entry points during characterization. [jQuery support](https://jquery.com/support/) excludes 1.x. Inventory Bootstrap 4.3.1, [deprecated Chosen](https://github.com/harvesthq/chosen), Select2 3.5.1 and dependent scripts before upgrades.

The Dockerfile copies only `package.json` before npm install and invokes the napa install script again. Napa fetches highlightTextarea and elastic separately. markItUp is a Git dependency and legacy jQuery uses an archive. Pin and verify all inputs. Replace [retired Node Sass](https://sass-lang.com/blog/node-sass-is-end-of-life/) 4.12.0 with Dart Sass in Grunt's `sass-bootstrap` step after capturing CSS and screenshots.

## Local development status

`docker compose config --quiet` parsed with Compose 5.8.1, warning about missing HOME, obsolete version and external network syntax. The Docker Desktop Linux engine pipe was unavailable. PHP and Composer were absent from PATH. No images were pulled. Docker Hub tag metadata returned amd64 entries for [webvariants PHP 7.2](https://hub.docker.com/v2/repositories/webvariants/php/tags/7.2-fpm-alpine), [PHP 7.3](https://hub.docker.com/v2/repositories/webvariants/php/tags/7.3), [Nginx](https://hub.docker.com/v2/repositories/webvariants/nginx-acme-and-more/tags/latest), Percona Server MongoDB 3.6, MailDev, Memcached, Node 12 and Alpine 3.10. Registry entries alone cannot establish buildability.

- Compose expects external mysql and proxy networks, a separate MySQL server and Traefik routing. It uses host identities, Linux mounts, Xdebug and XHGui/Mongo. The image build instead links configuration under `data/config`. The development bind mount does not install `docker/config-develop` automatically.
- The historical guides `5c64998:doc/install.txt` and `5c64998:doc/docker-develop.md` covered Apache/Bower and the original Docker stack. The Docker guide reported MySQL 8 import problems and used incorrect asset and mail commands. The old `npm` wrapper mounted the entire home directory. See [local development](local-development.md) and [scheduled tasks](scheduled-tasks.md) for current commands.
- The GitLab CI pipeline was removed. Its historical build, tagging and deployment jobs remain in Git at `5c64998:.gitlab-ci.yml`. Start with [package L1](modernization-plan.md) before running historical services. Keep fixtures and credentials isolated.
