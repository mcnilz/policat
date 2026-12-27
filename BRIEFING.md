# PoliCAT – Modernization Briefing

> **Historical input.** Martin clarified on 26 December 2026 that there is no installation to migrate and no required legacy integration or client. Prioritize a clean installation and remove obsolete dependencies pragmatically. Production used Varnish and Memcached. The [current plan](docs/modernization-plan.md) supersedes conflicting assumptions below.
>
> The original phase numbers below are historical. The [current epic checklist](docs/modernization-plan.md#epic-checklist) inserts Legacy Removal & Simplification as Epic 4. Original phases 4–7 now correspond to Epics 5–8.

## 1. Project background

Repository: https://github.com/mcnilz/policat

PoliCAT is an existing, historically production-proven campaigning
platform developed at webvariants.

The original developer participating in this modernization is Martin
Schnabel (GitHub: mcnilz). Many historical commits can be identified
by these names.

The repository is a fork of webvariants/policat and contains
approximately 603 commits. The latest inspected snapshot is from
March 2020.

The project is published under the MIT license. Individual third-party
dependencies may have different licenses.

### Historical context

PoliCAT was used for large-scale political campaigns, including the
European Stop TTIP initiative.

According to the original developer:

- More than 250,000 signings were processed within two weeks.
- Traffic peaks were a significant engineering challenge.
- The application ran on a dedicated Host Europe server.
- The server probably had only 4 GB of RAM.
- MySQL ran on the same physical server as the application.
- Database performance required considerable optimization.
- Backend queries for exports, searches and lists were particularly
  challenging.
- Database schema design required compromises between read and write
  performance.

These historical figures are developer recollections, not independently
verified benchmark results.

The existing architecture contains substantial operational experience.
Preserve that knowledge during modernization.

## 2. Modernization objective

Restore PoliCAT to a maintainable, secure and operational state using
currently supported technologies, while preserving its existing
functionality, architecture and performance characteristics wherever
reasonable.

This is an evolutionary modernization of an existing product.

A complete rewrite is explicitly out of scope unless separately agreed.

### Primary goals

- Restore local development.
- Make the application buildable from a clean checkout.
- Upgrade to a supported PHP runtime.
- Replace abandoned dependencies where practical.
- Preserve existing business behavior.
- Preserve database compatibility and existing data.
- Restore and improve automated testing.
- Preserve resource efficiency.
- Establish a reliable security baseline.
- Document development, deployment and operational procedures.

### Non-goals

- Rewriting the application in .NET.
- Migrating to modern Symfony as part of the initial restoration.
- Introducing React, Next.js or another SPA framework.
- Introducing microservices.
- Introducing Kubernetes.
- Introducing cloud-specific infrastructure.
- Replacing MySQL without a demonstrated need.
- Redesigning the user interface.
- Adding unrelated product features.

## 3. Engineering philosophy

Apply proportional architecture.

Prefer simple, understandable and measurable solutions.

The historical application demonstrated that significant workloads
can be handled with relatively modest infrastructure.

Preserve the following principles:

- Avoid unnecessary work.
- Avoid unnecessary database queries.
- Avoid unnecessary cache invalidation.
- Avoid unnecessary network calls.
- Prefer efficient algorithms over additional infrastructure.
- Keep the number of runtime dependencies small.
- Prefer existing mechanisms when they remain suitable.
- Measure performance before optimizing.
- Introduce complexity only when justified by evidence.
- Keep development and deployment reproducible.
- Minimize infrastructure and operational overhead.

Do not assume that a more recent architectural pattern automatically
provides a better solution.

Existing unusual implementation decisions may be intentional
performance optimizations. Investigate their history and purpose before
replacing them.

## 4. Existing product functionality

PoliCAT provides functionality including:

- Campaign management
- Online petitions
- Email actions
- Email-to-list actions
- Pledges
- European Citizens' Initiative integration via OpenECI
- Embeddable widgets
- Customizable forms
- Multilingual content
- Signing verification
- Email subscriptions and consent
- Campaign-specific permissions
- Widget-specific permissions and data ownership
- Data exports
- Incremental exports
- Signing search
- Email delivery
- Scheduled operations
- Usage quotas
- Billing
- PayPal integration
- Statistics

Treat this list as an initial inventory. Verify the complete feature
set against the repository.

## 5. Existing architecture

The historical architecture is a PHP monolith with separate Symfony
applications for administrative functionality and public widgets.

Important technologies include:

| Component | Historical technology |
|---|---|
| Runtime | PHP 7.2 |
| Framework | Symfony 1.5, LExpress fork |
| ORM | Doctrine 1, LExpress fork |
| Database | MySQL |
| Reverse proxy cache | Varnish |
| Application cache | Memcached |
| Web server | Nginx in Docker setup |
| PHP execution | PHP-FPM |
| Email | SwiftMailer |
| Background processing | Symfony tasks and cron |
| Frontend | jQuery and Bootstrap |
| Asset compilation | Grunt |
| Dependency management | Composer and npm |
| Local infrastructure | Docker Compose |
| Historical CI/CD | GitLab CI |
| Load testing | Apache JMeter |
| Profiling | XHProf and XHGui |

The checked-in Docker environment represents a later development stage.
Do not assume that it exactly reproduces the infrastructure used during
the TTIP campaign.

### Important directories

| Path | Purpose |
|---|---|
| apps/frontend | Administrative and website application |
| apps/widget | Public widget application |
| config | Project configuration and database schema |
| lib/model/doctrine | Domain objects and database queries |
| lib/form | Form handling and validation |
| lib/task | Background jobs |
| lib/mailer | Custom email delivery infrastructure |
| lib/cache | Cache-related extensions |
| lib/validator | Custom validators |
| plugins | Vendored Symfony plugins |
| docker | Docker-related configuration |
| test/stresstest | JMeter load tests |
| web | Public assets and entry points |
| data | Fixtures, SQL and application data |

### Important files

- composer.json
- composer.lock
- package.json
- package-lock.json
- Dockerfile
- docker-compose.yml
- Gruntfile.js
- crontab
- .gitlab-ci.yml (removed after discovery, available in commit 5c64998)
- config/ProjectConfiguration.class.php
- config/doctrine/schema.yml
- config/varnish.vcl
- config/factories.yml.dist
- doc/install.txt
- doc/docker-develop.md

## 6. PHP dependency assessment

The following versions were identified in the historical lockfile
and compared with available packages in December 2026.

Recheck all versions and compatibility before implementation.

| Existing package | Existing version | Modernization candidate |
|---|---|---|
| PHP | 7.2.* | PHP 8.5 |
| lexpress/symfony1 | 1.5.11 | friendsofsymfony1/symfony1 1.5.27 |
| lexpress/doctrine1 | dev-master | friendsofsymfony1/doctrine1 1.4.7 |
| swiftmailer/swiftmailer | 6.2.3 | friendsofsymfony1/swiftmailer 6.4.3 |
| dompdf/dompdf | 0.8.5 | 3.1.6 |
| ezyang/htmlpurifier | 4.12.0 | 4.19.1 |
| michelf/php-markdown | 1.9.0 | 2.0.0 |
| inlinestyle/inlinestyle | 1.2.7 | pelago/emogrifier |
| paypal/rest-api-sdk-php | 1.14.0 | paypal/paypal-server-sdk |
| lox/xhprof | dev-master | Remove or replace |

### FriendsOfSymfony1

The most important discovery is the continued community maintenance
of the original framework ecosystem.

- https://github.com/FriendsOfSymfony1/symfony1
- https://github.com/FriendsOfSymfony1/doctrine1
- https://github.com/FriendsOfSymfony1/swiftmailer

The original LExpress packages are marked as abandoned and point
towards these successor packages.

The Symfony 1 community fork advertises PHP 8.5 compatibility.

Doctrine 1 received a release on December 17, 2026 and provides
PHP 8.5 test support.

This makes modernization without a framework rewrite a realistic
option.

### Composer migration considerations

- Preserve the existing lib/vendor directory initially.
- Replace the abandoned LExpress packages.
- Prefer stable, versioned dependencies over dev-master.
- Investigate and remove historical version aliases where possible.
- Review transitive dependencies.
- Generate and commit a reproducible lockfile.
- Verify compatibility with a current Composer version.
- Run Composer dependency security audits.
- Do not silently disable dependency security checks.

The original composer.json contains a SwiftMailer version alias:

    "swiftmailer/swiftmailer": "6.2.3 as 5.2.1"

Additionally, the selected Symfony 1 fork may already depend on the
community SwiftMailer package.

Resolve the actual dependency graph before adding explicit packages.

### Application-specific compatibility risks

Inspect these components carefully:

- Custom Doctrine class alias
- Custom sfCultureInfo implementation
- Memcache compatibility shim
- Custom SwiftMailer integration
- Custom Doctrine-backed mail spool
- Doctrine model classes
- Generated Doctrine base classes
- Generated Symfony form classes
- Custom caching implementations
- Historical PHP compatibility workarounds

Important files include:

- config/ProjectConfiguration.class.php
- lib/i18n/sfCultureInfo.class.php
- lib/memcacheshim/memcacheshim.php
- lib/mailer/policatMailer.class.php
- lib/mailer/policatDoctrineSpool.class.php
- lib/cache/sfViewCacheTagManagerPolicat.class.php

## 7. Vendored Symfony plugins

The repository includes:

- sfCacheTaggingPlugin
- sfDoctrineGuardPlugin
- sfFormExtraPlugin

These plugins are checked directly into the repository.

Investigate:

- Compatibility with PHP 8.5
- Compatibility with FriendsOfSymfony1
- Existing local modifications
- Available maintained upstream versions
- Authentication and authorization behavior
- License information

Do not replace vendored plugins blindly.

Preserve local modifications unless their purpose has been understood
and an equivalent solution has been implemented.

## 8. Frontend and build dependencies

Historical versions identified in the npm lockfile include:

| Package | Version |
|---|---|
| bootstrap | 4.3.1 |
| chosen-js | 1.8.7 |
| grunt | 1.0.4 |
| grunt-cli | 1.3.2 |
| grunt-contrib-copy | 1.0.0 |
| grunt-contrib-cssmin | 2.2.1 |
| grunt-contrib-less | 1.4.1 |
| grunt-contrib-uglify | 3.4.0 |
| grunt-exec | 1.0.1 |
| jquery | 3.4.1 |
| jquery legacy | 1.10.2 |
| jscolor-picker | 2.0.4 |
| napa | 3.0.0 |
| node-sass | 4.12.0 |
| popper.js | 1.15.0 |
| select2 | 3.5.1 |
| showdown | 1.9.0 |
| tether | 1.4.7 |

Additional dependencies include:

- markItUp
- jquery-highlightTextarea
- jquery-elastic

Some dependencies are installed directly from historical GitHub
references using napa.

### Known maintenance issues

- Node Sass is end-of-life.
- Bootstrap 4 is end-of-life.
- jQuery 1.x is unsupported.
- jQuery 3.x has limited maintenance.
- Chosen is deprecated.
- Several historical jQuery plugins require investigation.

### Recommended approach

- Restore asset compilation first.
- Replace Node Sass with Dart Sass.
- Check compatibility of existing Sass sources.
- Investigate replacement of napa with standard dependency management.
- Retain Grunt initially if practical.
- Identify why two jQuery versions are required.
- Upgrade frontend libraries incrementally.
- Preserve widget embedding compatibility.
- Establish visual regression tests before major frontend changes.

Do not combine a frontend redesign with runtime modernization.

## 9. Performance-sensitive architecture

Performance is a core product requirement.

Large campaigns may generate sudden traffic peaks following newsletter
delivery, media coverage and social media activity.

Average traffic is not a sufficient performance metric.

### Historical optimizations

The application already contains several deliberate optimizations:

- Reverse proxy caching
- Application-level caching
- Sessionless widget application
- Cached signing counters
- Selective cache invalidation
- Direct SQL for selected operations
- Asynchronous email delivery
- Bounded background processing
- Dedicated load testing environment

These mechanisms must be understood before refactoring.

### Widget caching

Relevant files:

- config/varnish.vcl
- apps/widget/config/factories.yml
- apps/widget/config/cache.yml
- apps/widget/modules/widget/config/cache.yml
- apps/widget/modules/widget/actions/actions.class.php

The widget application uses sfNoStorage to avoid unnecessary session
handling.

Historical cache lifetimes include:

| Resource | TTL |
|---|---:|
| Signing form | 3600 seconds |
| Petition text | 600 seconds |
| Widget outer frame | 60 seconds |
| Widget page | 60 seconds |
| Signing counter | 60 seconds requested TTL |

The repository includes a Varnish configuration fragment dating back
to April 2015.

Public widget resources were designed to be cacheable independently
of browser cookies.

Preserve efficient caching while establishing strict isolation between
public and personalized content.

### Intentional ORM bypass

The signing controller contains direct SQL updates with the following
comment:

    DQL query would invalidate petition cache so let's use SQL

This is an intentional optimization.

Do not replace these statements with ORM operations without measuring
the resulting cache invalidation and database behavior.

### Signing database workload

Important files:

- apps/widget/modules/widget/actions/actions.class.php
- lib/form/doctrine/PetitionSigningForm.class.php
- lib/model/doctrine/PetitionSigning.class.php
- lib/model/doctrine/PetitionSigningTable.class.php
- lib/model/doctrine/PetitionSigningSearchTable.class.php
- lib/validator/ValidatorUniqueEmail.class.php

The historical signing process appears to involve:

- Duplicate email validation
- Persistence of a signing
- Additional duplicate handling
- Search keyword persistence
- Petition activity timestamp update
- Widget activity timestamp update
- Optional email queue persistence

The original developer remembers a very low number of SQL statements
in the best case.

Preliminary static analysis suggests that the actual number varies
depending on form fields, configuration, search keywords and email
delivery.

The historical search implementation persists individual keywords
within a transaction.

Do not treat previous static query-count estimates as measured facts.

Establish actual SQL query counts using instrumentation for:

- Cold cache
- Warm cache
- Minimal signing form
- Typical signing form
- Extended signing form
- Duplicate signing
- Email verification
- Signing confirmation
- Different action types

Record reads, writes, transaction boundaries and execution times
separately.

### Potential future optimizations

Only pursue these after establishing a baseline:

- Batched search keyword insertion
- Deferred search index maintenance
- Coalesced activity timestamp updates
- Improved query plans
- Cache stampede prevention
- More efficient duplicate handling
- Streaming exports
- Keyset pagination
- Resource isolation between frontend and widget workloads

Preserve business semantics, transactional guarantees and existing
behavior.

## 10. Database and backend performance

One of the most important historical engineering challenges was
balancing the needs of public signing traffic and administrative
queries.

The same MySQL database handled both workloads.

### Public widget workload

- High write throughput during peaks
- Predictable access patterns
- Very low latency requirements
- Minimal database round trips
- High cache effectiveness

### Administrative workload

- Dynamic filtering
- Large result sets
- Search
- Sorting
- Pagination
- Data exports
- Incremental exports
- Statistics
- Reporting

Additional indexes improve some administrative queries while adding
write amplification and memory consumption.

The database schema reflects historical compromises between these
requirements.

### Important historical commits

- 24db7c3 – db performance #173
- 0d899cc – add missing search index #173

The first commit changes a database query used by the signing download
form.

The second commit adds an index for signing search keywords.

Inspect these commits and related history before changing database
queries.

### Database modernization rules

- Preserve existing data.
- Establish migration tests.
- Use representative synthetic datasets.
- Analyze query execution plans.
- Measure index storage and write overhead.
- Avoid schema changes based solely on theoretical improvements.
- Verify MySQL compatibility, SQL modes, collations and character sets.
- Review transaction boundaries and concurrency behavior.
- Avoid introducing additional database infrastructure prematurely.

A separate read model may be considered later if measurements justify
it.

## 11. Background processing

The application uses Symfony tasks executed through cron.

Relevant tasks include:

- policatDeletePendingTask
- policatRecallPendingTask
- policatSendEmailsTask
- policatSigningsSearchTask
- policatEmailHashTask
- policatEmailHashWorkerTask
- policatActionScheduleTask
- openEciFetchCounterTask
- geoCronLoopTask
- quotaCheckTask
- sendDigestEmailTask
- mailexportTask
- signings24Task

Historical behavior includes:

- Signing reminders after three days.
- Removal of unconfirmed signings after fourteen days.
- Processing pending signings in batches of up to 1,000.
- Periodic email queue processing.
- Scheduled campaign activation.
- Periodic counter and quota updates.

Verify all actual defaults against code and configuration.

Review background processing for:

- Idempotency
- Concurrent execution
- Locking
- Retry behavior
- Failure recovery
- Transaction consistency
- Duplicate email delivery
- Resource consumption
- Observability

Retain the existing cron-based approach where appropriate.

## 12. Security and privacy requirements

PoliCAT processes personal information that may reveal political
opinions.

Security and privacy are fundamental product requirements.

The historical code has not yet undergone a comprehensive security
assessment.

Previous discussions identified review priorities, not confirmed
vulnerabilities.

### Security review scope

- Authentication
- Authorization
- Campaign isolation
- Widget ownership
- Administrative permissions
- Data export permissions
- Signing verification
- Unsubscribe and deletion workflows
- Email delivery
- Session management
- CSRF protection
- Output encoding
- HTML sanitization
- Database parameterization
- Cache isolation
- Secrets management
- Dependency maintenance
- Data retention
- Logging and personal data minimization

### Widget cache hash

The widget application contains a hash validation mechanism involving:

    Widget::isValidLastHash($id, $hash)

Document its intended purpose and legitimate lifecycle.

Distinguish between:

- Cache versioning
- Cache invalidation
- Resource identification
- Access control
- Signing verification

Public widget identifiers must not be relied upon as private
authorization credentials.

Preserve the ability to cache public widget resources efficiently.

### Signing verification

Document the complete signing lifecycle:

1. Form submission.
2. Validation.
3. Persistence.
4. Confirmation email.
5. Confirmation by the signer.
6. Status transition.
7. Counting.
8. Optional subscription.
9. Reminder processing.
10. Expiration and deletion.

Establish modern defensive requirements for verification tokens:

- Cryptographically secure generation.
- Sufficient entropy.
- Explicit purpose binding.
- Binding to the relevant signing.
- Defined expiration.
- Single-use semantics where applicable.
- Atomic state transitions.
- Appropriate token storage.
- No sensitive token values in application logs.
- Protection against accidental confirmation by automated email
  link scanners.
- Safe handling of concurrent confirmation requests.

Use established, supported security primitives and libraries.

### Cache privacy

Public content may be cached only when independent of individual
users and signings.

Personalized responses, confirmation workflows, administrative
responses and data exports require appropriate cache restrictions.

Use synthetic data and controlled local test environments for security
and regression testing.

Do not use production systems or real supporter data.

## 13. Testing strategy

The inspected repository contains JMeter stress tests and limited
visible automated regression test infrastructure.

Establish characterization tests before significant behavior changes.

### Existing load tests

Important files:

- test/stresstest/signing-workflow.jmx
- test/stresstest/widgets.csv

The historical JMeter scenario covers:

1. Fetch widget JavaScript.
2. Load signing page.
3. Submit signing.
4. Confirm signing.

A dedicated Symfony stress environment exists.

Ensure that test-only behavior remains isolated from production
configuration.

### Recommended test layers

#### Unit tests

- Domain rules
- Signing status transitions
- Form validation
- Permission decisions
- Counter calculations
- Data retention rules
- Email template behavior

#### Integration tests

- Doctrine persistence
- Database migrations
- Transaction behavior
- Cache invalidation
- Mail queue processing
- Background tasks
- Search indexing
- Export correctness

#### Browser tests

Prefer Playwright for important end-to-end workflows.

Cover:

- Administrative login
- Campaign creation
- Petition creation
- Widget creation
- Widget embedding
- Signing
- Confirmation
- Duplicate handling
- Subscription
- Unsubscription
- Signing search
- Export
- Permission boundaries

#### Performance tests

Restore the existing JMeter workflow.

Measure:

- Requests per second
- Successful signings per second
- P50, P95 and P99 response times
- SQL statements per request
- Database execution time
- Cache hit rate
- PHP memory consumption
- CPU utilization
- Disk I/O
- Queue processing delay
- Failed requests

Include concurrent scenarios combining signing traffic with
administrative exports and searches.

## 14. Historical hardware benchmark

An interesting optional benchmark is to reproduce the historical
resource constraints.

Suggested benchmark environment:

- Single host
- 4 GB total memory budget
- Limited CPU allocation
- Local MySQL instance
- PHP-FPM
- Nginx
- Varnish
- Memcached
- Background workers

Use Docker resource limits where appropriate.

The objective is to understand how efficiently a modernized PoliCAT
can operate on modest hardware.

Do not claim historical performance equivalence without measured
evidence.

## 15. Development environment

The developer primarily uses:

- Windows 11
- PowerShell 7
- Docker Desktop
- WSL2
- JetBrains IDEs
- Git
- Codex

Prefer containerized development.

The host should require as few additional development tools as
possible.

Provide PowerShell-compatible commands for common development tasks.

The preferred local workflow should eventually support:

- Starting the application
- Initializing the database
- Loading synthetic fixtures
- Building frontend assets
- Running migrations
- Running automated tests
- Inspecting application logs
- Capturing database query statistics
- Running load tests
- Resetting the local environment safely

External email delivery and payment processing must remain disabled
or sandboxed during local development.

## 16. Suggested modernization phases

### Phase 0 – Repository discovery

- Inspect the repository thoroughly.
- Identify the actual application architecture.
- Read existing documentation.
- Inventory dependencies and vendored code.
- Inspect historical commits where relevant.
- Identify build and runtime blockers.
- Document assumptions and uncertainties.
- Create a prioritized modernization backlog.

### Phase 1 – Historical baseline

- Restore an isolated local development environment.
- Reproduce the historical build where feasible.
- Establish synthetic fixtures.
- Capture baseline behavior.
- Record baseline performance.
- Identify PHP and database compatibility issues.

Historical unsupported software may be used temporarily in an
isolated local environment for characterization.

Avoid spending excessive effort reproducing obsolete infrastructure
when a supported replacement provides a more practical path.

### Phase 2 – Characterization tests

- Establish a minimal automated test infrastructure.
- Cover the most important signing workflows.
- Cover administrative login and permissions.
- Cover email confirmation.
- Establish database migration tests.
- Capture representative frontend screenshots.

### Phase 3 – PHP modernization

- Upgrade Composer.
- Introduce FriendsOfSymfony1 dependencies.
- Upgrade PHP.
- Resolve compatibility issues.
- Repair vendored plugins.
- Verify Doctrine behavior.
- Restore email delivery through a local mail sink.
- Restore CLI tasks.

### Phase 4 – Frontend modernization

- Restore npm dependency installation.
- Replace Node Sass.
- Restore asset generation.
- Resolve abandoned frontend dependencies.
- Upgrade libraries incrementally.
- Preserve existing visual appearance.

### Phase 5 – Security and privacy

- Establish a documented security baseline.
- Address unsupported dependencies.
- Modernize verification and authentication mechanisms.
- Verify authorization boundaries.
- Verify cache privacy.
- Review data retention.
- Establish regression tests for defensive controls.

Security requirements apply throughout all phases.

### Phase 6 – Database and performance

- Restore JMeter scenarios.
- Establish representative datasets.
- Measure signing performance.
- Investigate expensive backend queries.
- Optimize based on evidence.
- Validate behavior under constrained hardware.

### Phase 7 – Operational readiness

- Simplify and document deployment.
- Establish backup and restore procedures.
- Verify upgrade procedures.
- Document configuration.
- Establish dependency update procedures.
- Verify production readiness separately.

Production deployment is outside the initial modernization scope.

## 17. Agent working instructions

Work incrementally.

Before implementing substantial changes:

1. Understand existing behavior.
2. Identify relevant historical decisions.
3. Establish regression coverage.
4. Explain the proposed change.
5. Implement the smallest reasonable solution.
6. Verify behavior.
7. Document relevant findings.

Prefer small, reviewable commits.

Keep unrelated changes separate.

Avoid:

- Large mechanical rewrites mixed with functional changes.
- Unnecessary abstractions.
- Speculative infrastructure.
- Dependency upgrades without compatibility checks.
- Silent changes to business behavior.
- Removing apparently obsolete code without understanding its purpose.
- Replacing optimized SQL without performance evidence.
- Disabling tests to make builds pass.
- Treating generated code as manually maintained source without
  investigating its generation process.

Maintain concise project documentation.

Use Mermaid diagrams where they improve understanding.

Suggested documentation files:

- AGENTS.md
- docs/architecture.md
- docs/development.md
- docs/dependencies.md
- docs/security.md
- docs/performance.md
- docs/modernization-plan.md
- docs/domain-glossary.md

Create documentation only when it provides practical value.

## 18. Open questions

The following questions remain unresolved:

- Which historical Docker images are still available?
- Can the existing application be reproduced without obsolete
  private infrastructure?
- Which PHP extensions are actually required?
- Which vendored plugins require PHP 8 compatibility changes?
- Can the FriendsOfSymfony1 packages be integrated directly?
- Which external services are mandatory for basic operation?
- Which historical integrations should remain supported?
- How are generated Doctrine classes maintained?
- What is the actual SQL query count per signing?
- Which caches are essential for signing performance?
- Which historical optimizations remain relevant on modern MySQL?
- What are the exact semantics of the widget cache hash?
- What are the complete signing verification and deletion lifecycles?
- Which database migrations are required for an existing installation?
- Which parts of the historical application are still operationally
  relevant?

Investigate these questions through repository inspection and
controlled local execution.

## 19. Definition of success

The initial modernization is successful when:

- A clean checkout can be started locally.
- The application uses a supported PHP version.
- The dependency graph is reproducible.
- Core administrative workflows function.
- Campaigns and widgets can be created.
- Signing and confirmation work.
- Email delivery can be tested locally.
- Search and export work.
- Database migrations are verified.
- Automated regression tests cover critical workflows.
- The historical load test can be executed.
- Security and privacy requirements are documented and verified.
- Remaining technical debt is explicitly documented.
- The application remains understandable and operationally simple.

## 20. Evidence and verification

This briefing combines:

- Historical knowledge from the original developer.
- Static inspection of selected repository files.
- Historical commit inspection.
- Dependency research performed in December 2026.
- Proposed modernization decisions.

The application has not yet been built or executed during the
preparation of this briefing.

No complete dependency resolution, security audit, database profiling
or load benchmark has been performed.

Treat the repository, executable tests and measured behavior as the
authoritative technical evidence.

Correct assumptions in this document whenever stronger evidence
becomes available.
