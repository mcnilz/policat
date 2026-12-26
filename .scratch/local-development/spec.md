# Epic 1 · Local Development

**Status:** ready-for-agent

## Problem Statement

A developer with a fresh checkout cannot reliably run PoliCAT without an external database, proxy network, legacy tools and undocumented local settings. There is no repeatable way to verify a signing without risking contact with external services.

## Solution

Provide a documented Docker Compose workflow on Windows with PowerShell. A developer can initialize an isolated instance, create and embed a petition, sign it with synthetic data, confirm it through a local mailbox and reset the instance.

## User Stories

1. As a developer, I want to start from a clean checkout with Git, PowerShell and Docker Desktop so that I can avoid machine-specific dependencies.
2. As a developer, I want local secrets and a synthetic administrator generated during setup so that no shared password is required.
3. As a developer, I want to see service readiness and safe logs so that I can diagnose a failed start.
4. As an organizer, I want to sign in and create a campaign and localized petition so that I can test the existing administration interface.
5. As an organizer, I want to create a widget and embed it on a separate local page so that I can verify the public experience.
6. As a supporter, I want to submit a valid signing for a petition requiring verification so that I receive a local confirmation message.
7. As a supporter, I want to confirm through the mailbox so that the petition counts my participation.
8. As an organizer, I want to see the confirmed signing and updated counter so that I can verify the outcome.
9. As a developer, I want to exercise mail processing and cache clearing locally so that I can reproduce the workflow without production jobs.
10. As a developer, I want a restart to preserve local work and an explicit project reset to restore synthetic data so that repeated testing is safe.
11. As a developer, I want to rebuild frontend assets without installing Node.js on the host so that I can test changes in both applications.
12. As a maintainer, I want to verify a fresh database and a future schema change on disposable data so that subsequent development has a reliable starting point.
13. As a maintainer, I want to know which integrations were removed or disabled so that I can run the core workflow without provider credentials.
14. As a contributor, I want documented commands for setup, dependency checks, tests and shutdown so that I can reproduce another developer's results.

## Implementation Decisions

- **L1 · Local isolation.** Run the two Symfony 1 applications behind Nginx and PHP-FPM with MySQL, Memcached and a local mail sink. Use Docker Desktop with Linux containers and PowerShell 7. Provide project-owned networking, storage and health checks. Bind published ports to loopback. Keep host home directories, external proxy networks, Varnish, XHGui and MongoDB out of the required setup.
- **L2 · Integrations.** Review Facebook, PayPal and billing, OpenECI, mailing providers, incoming APIs, profiling and external scripts. Trace callers, routes, jobs, credentials, data and dependencies. Record each decision. Remove obsolete parts individually and keep retained providers disabled or simulated locally. Allow dependency downloads during builds. Prevent live delivery, payments and provider calls during the local workflow.
- **L3 · Runtime.** Try patched PHP 8.5, Composer 2 and FriendsOfSymfony1. Compare with a bounded historical boot attempt. Stop historical reconstruction if it requires private infrastructure or extensive repairs. Record dependency conflicts, extensions, audit findings and boot results for administration, widgets and CLI separately. Prefer the supported runtime. If a temporary isolated runtime is necessary, document the blocker and the work remaining for Epic 3. Preserve security checks.
- **L4 · Database.** Establish one documented installation path from an empty MySQL volume with synthetic fixtures and a locally generated administrator credential. Record the schema baseline, SQL mode, charset and collation. Check generated tables, foreign keys, reserved identifiers and index names against the installed schema. Exercise the 24-hour statistics task and a disposable forward migration and restore.
- **L5 · Assets.** Pin the build environment and inputs. Preserve the existing Grunt workflow where practical. Record replacements for unavailable inputs. Verify dashboard, signing and retained pledge assets. Keep separate widget and administration dependencies until browser behavior is understood.
- **L6 · First working checkout.** Document PowerShell commands for initial setup, start, status, logs, database initialization, asset build, cache clearing, processing queued mail, testing, shutdown and reset. Generate configuration and secrets outside Git. Repeated startup must preserve data and credentials. Make destructive reset explicit and limited to this project.

## Testing Decisions

Use two observable boundaries. Automate the core smoke tests and record reproducible checks for the remaining acceptance criteria.

### Developer workflow through PowerShell and Docker Compose

- [x] From a clean checkout, start all required services without host PHP, Composer, Node.js, external networks or provider credentials. Verify readiness and useful diagnostics when a required service is unavailable.
- [x] Verify loopback bindings and blocked external delivery using controlled local substitutes. Check that logs and test reports omit credentials, signing codes and supporter details.
- [x] Initialize twice from separate empty volumes and compare schema and fixture outcomes, allowing generated credentials to differ. Verify statistics, a forward migration and restoration of the original synthetic records.
- [x] Produce matching runtime assets from two clean builds. Verify required assets load for each retained screen.
- [x] Run cache clearing and mail processing. Restart and verify saved work survives. Reset and repeat the workflow. Verify unrelated resources are untouched and the Git working tree remains clean.

### Organizer and supporter workflow through a browser and local mailbox

- [x] Sign in as the synthetic administrator. Create a campaign, a localized petition requiring confirmation and a widget. Embed it on a separate local page and open it in a fresh browser session.
- [x] Record the initial participant count. Submit one synthetic signing and confirm it is pending and excluded from the count. Process the queue and find the corresponding confirmation message in the local mailbox.
- [x] Follow the real message link. Verify the signing is counted and verified in administration and the public count increases by one within the documented cache refresh interval.
- [x] Use ordinary application routes throughout. The historical JMeter scenario supplies the request sequence. The browser test must obtain its link from mail and must never rely on stress-mode response data.

## Out of Scope

Production deployment, historical data migration, compatibility with retired clients, a full regression matrix, broad runtime and UI upgrades, performance tuning and a complete security audit belong to separate work. Local isolation and safe handling of data apply from the first run.

## Further Notes

Close this epic after verifying the checklist and recording the tested environment, integration decisions, runtime comparison, limitations and repeatable commands. The first successful workflow establishes a local characterization baseline. Production readiness requires a separate review.

## Resolution

Verified the twelve tickets on Windows and Docker Desktop. See [local development](../../docs/local-development.md) for reproduction, tested versions, runtime and database results, and [integration decisions](../../docs/local-integrations.md) for isolation and deferred removals. The fresh-clone run and repeat after reset both confirmed one participant through Mailpit without a forced cache clear. The clean working tree check compared status before and after the workflow with the proposed patch applied. Legacy PHP failed its audit. Production hardening, broad regression testing and performance characterization remain separate work.
