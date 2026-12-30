# PoliCAT

PoliCAT is an open-source platform for running multilingual petitions. Organizers can manage campaigns, translate petitions and embed signing forms on partner websites. Supporters can sign a petition and confirm their participation by email. Organizers can then check the verified signatures in the dashboard and see the public counter update.

Browse the [documentation index](docs/README.md) for setup guides, architecture, test scenarios and performance results.

## About this refresh

This repository is an **AI-assisted refresh of the original PoliCAT platform** developed at webvariants. The original software powered campaigns including the European Stop TTIP initiative. This fork picks up the codebase from March 2020.

AI coding agents help trace how the original system works, update dependencies, implement changes and write tests. The project keeps the existing applications and checks their behavior as the code evolves. You can follow the work in the [modernization plan](docs/modernization-plan.md) and the [Git-tracked issues](.scratch/local-development/issues/).

**Current status.** Local checks passed for PHP 8.5, signing, confirmation and exports on strict MySQL. The [temporary Composer audit exception](docs/local-development.md#supported-php-runtime) for three email validator advisories blocks release. Security review and production hardening remain outstanding. Use synthetic data only and keep the development environment private.

## Quick start

The tested setup uses Windows, Git, PowerShell 7 and Docker Desktop running Linux containers. Docker builds the PHP, Composer and Node.js environments. The first build needs internet access to download dependencies.

Check out the `refresh` branch and run these commands from the repository root in PowerShell.

```powershell
./dev.ps1 assets
./dev.ps1 start
./dev.ps1 init
./dev.ps1 smoke
```

Run `init` once per empty database. On subsequent visits, `./dev.ps1 start` brings the services back with your existing data and credentials.

`./dev.ps1 start` includes [Grafana](http://127.0.0.1:13000/) and local telemetry at twelve traces per minute. Use `./dev.ps1 start -NoTelemetry` to run without collection. The [local application containers](docs/local-development.md#container-storage) use read-only roots. Stopping PHP discards sessions and temporary exports. See [Local services and credentials](docs/local-development.md#local-services-and-credentials) for links and access instructions.

The [homepage](http://127.0.0.1:18080/) shows the four active actions from **Demo | Stadtgarten · City Garden**. Each has German and English widgets. Sign in and open the petition's data view to see six counted participants. The [demo fixtures](docs/local-development.md#demo-campaign) also include six pending, blocked or duplicate signings outside that list.

Open [PoliCAT](http://127.0.0.1:18080/login) and sign in as `admin@example.test`. Setup generates a unique password in the Git-ignored file `.local/admin`. To copy it without printing it in the terminal, run the following in a private session with clipboard sync disabled.

```powershell
Get-Content -Raw .local/admin | Set-Clipboard
```

Clear the clipboard after signing in. Keep the entire `.local/` directory private.

## Try a petition

For a guided walkthrough, follow the [manual browser check](docs/local-development.md#manual-browser-check). Start with a [new action](http://127.0.0.1:18080/action/new), create an active translation and save a widget. Enable required email verification in the action settings.

Open `http://127.0.0.1:18081/ID` in a private window, replacing `ID` with the widget ID. Sign with a synthetic address under `example.test`. Run `./dev.ps1 mail`, then open [Mailpit](http://127.0.0.1:18025) and follow the confirmation link. Approve the signing on the review page. Opening the link alone leaves the signing pending. The signing should move from pending to verified. Allow up to 90 seconds for the public count to update.

To run the same workflow automatically, use the browser test. Each run creates a new campaign, petition, widget and signing.

```powershell
./dev.ps1 browser
```

## Development commands

See [all dev.ps1 commands](docs/local-development.md#first-run-and-devps1-commands) for the setup sequence and available options.

| Command | Purpose |
| --- | --- |
| `./dev.ps1 status` | Check service health and application readiness |
| `./dev.ps1 logs` | Inspect health check history without request contents |
| `./dev.ps1 smoke` | Test HTTP, PHP, MySQL, Memcached, local SMTP and outbound isolation |
| `./dev.ps1 assets` | Rebuild JavaScript and CSS with Docker |
| `./dev.ps1 clear` | Clear the Symfony cache |
| `./dev.ps1 mail` | Process one batch of queued mail |
| `./docker/local/check-database.ps1` | Test fresh installs, statistics, migration and restore on disposable databases |
| `./dev.ps1 stop` | Stop services and keep the database |

Use `./dev.ps1 reset -ConfirmReset` only when you want to **delete the local database and mailbox** and initialize a fresh instance. It preserves local credentials and generated assets.

## How it works

Nginx routes requests to two Symfony 1 applications running on PHP 8.5 with PHP-FPM. They share Doctrine models and a MySQL 8.4 database. The local stack includes Memcached and Mailpit. Only loopback ports are published.

| Path | Contents |
| --- | --- |
| [apps/frontend](apps/frontend/) | Organizer dashboard, campaigns, translations and participant management |
| [apps/widget](apps/widget/) | Public widgets, signing forms and confirmation routes |
| [lib](lib/) | Shared models, forms, mail handling and CLI tasks |
| [config/doctrine/schema.yml](config/doctrine/schema.yml) | Doctrine schema |
| [composer.lock](composer.lock) | Shared PHP 8.5 dependencies for both applications and the CLI |
| [docker/local](docker/local/) | Development images and automated checks |

See [local development](docs/local-development.md) for troubleshooting and dependency checks. The [architecture overview](docs/architecture.md) describes the historical codebase. The [integration inventory](docs/local-integrations.md) explains which external services are disabled or replaced locally.

## Contributing

Start with the [roadmap](docs/modernization-plan.md) and [contributor instructions](AGENTS.md). Keep changes focused, preserve existing translations and include a reproducible check for the behavior you change. In a pull request, describe the problem, your approach and the tests you ran.

For bug reports, include the steps to reproduce, expected and actual behavior, and relevant version numbers. Use synthetic examples. Keep credentials, supporter information and confirmation links out of reports and commits. Report suspected vulnerabilities privately to the maintainers. See [signing and privacy](docs/security.md) for known areas under review.

## License

PoliCAT is distributed under the [MIT License](LICENSE). Third-party components retain their own licenses and attribution notices.
