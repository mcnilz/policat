# Working on PoliCAT

Use English for code, comments, identifiers, tests, commits and repository documentation. Discuss the work with Martin in German. Preserve existing translations and public contracts.

## Agent skills

### Issue tracker

Track shared specs and individual Markdown issues in Git under `.scratch/`. For publishing, fetching, blocking and closing work, follow [the local tracker](docs/agents/issue-tracker.md).

### Triage labels

Use the [five standard triage roles](docs/agents/triage-labels.md) when assigning or changing issue status.

### Domain docs

Use a single project glossary and ADR directory. Follow [the domain documentation rules](docs/agents/domain.md) when exploring a feature or drafting specs and tickets.

## Documentation maintenance

- Lead with current behavior, working instructions and outstanding issues. Check them against the source, configuration and executable tests.
- Preserve historical findings, failed attempts, measurements and decisions. Label them with the revision or epic they describe and point readers to the current guidance.
- When a documented defect is fixed, update its status wherever it appears. Link the resolution and regression test, and distinguish verified fixes from checks still required before release.

- Update the [project README](README.md) in the same change whenever project status, prerequisites, setup steps, commands or workflows described there change.
- Keep the [documentation index](docs/README.md) in sync when adding, moving, renaming or removing documents under `docs/`. Group entries by topic and update each one-sentence description when the document's purpose changes.
- Before finishing, verify affected links and check that the index covers every other Markdown file under `docs/`.

## Before changing behavior

1. Read [the plan](docs/modernization-plan.md) when choosing work. Phase 0 covers discovery and documentation only. A backlog entry is a proposal, not authorization to implement it.
2. Trace the relevant path in [the architecture](docs/architecture.md) and current source. For authentication, supporter data, mail, signing or shared caches, also read [security and signing](docs/security.md). For setup, upgrades, builds or vendored code, read [dependencies and development](docs/dependencies.md).
3. Check Git history for unusual decisions, including commits by Martin Schnabel or mcnilz. Ask Martin when intent remains unclear. Record the answer beside the relevant finding. [The original briefing](BRIEFING.md) preserves recollections and proposals. Prefer current source, executable tests and measurements for technical claims.
4. Describe the smallest change and capture current behavior before substantial edits. Keep mechanical changes separate. Report checks run, blockers and remaining risks. Update affected documentation when evidence changes.

## Engineering boundaries

- Apply proportional architecture. Evolve the two Symfony 1 applications, shared MySQL database and CLI tasks. Justify new abstractions, services or dependencies with a specific measured need. A rewrite, UI redesign or deployment requires separate scope.
- For SQL, indexes, counters and cache changes, compare cold and warm signing under simultaneous search and export. Track SQL, invalidations, tail latency and resource cost. Preserve deliberate SQL and bounded work until an alternative proves equivalent.
- Target a clean installation. Martin confirmed there is no legacy system to migrate and no mandatory legacy integration or client. Remove obsolete parts in focused changes after checking callers, configuration, data and tests. Preserve useful product behavior. Do not build compatibility layers for hypothetical installations.
- Treat tracked plugins and framework overrides as project dependencies. Use `git ls-files plugins` because ignore rules hide them from some searches. Trace generation from `config/doctrine/schema.yml` before editing generated classes. Verify fresh schema creation and future migrations from the new baseline.
- Use isolated containers, synthetic data and a local mail sink. Disable external delivery, payments and live integrations. Keep secrets, supporter data and tokens out of logs, fixtures and commits. Never expose dev or stress controllers publicly.
- Keep lockfiles reproducible. Preserve audit checks, tests and third-party notices. Do not silently relax compatibility constraints, permissions, consent or retention rules.

## Repository privacy

- Commit only shared project files. Keep personal notes, local AI context and transcripts, editor settings, machine-specific paths, hostnames, usernames and personal contact details out of changes. Preserve required license and attribution notices.
- Keep credentials, tokens, private keys, local certificates and real configuration outside Git. Use placeholders in shared templates and generate unique secrets locally. Use synthetic identities and reserved example domains in tests and documentation.
- Keep database dumps, backups, user uploads, exports, logs and profiling captures local. Review screenshots and generated files for identifying data before sharing.
- Before committing, inspect `git status --short`, `git diff --cached --stat` and the staged content, including new files. Check new local paths with `git check-ignore -v`. Ignore rules do not protect tracked files. Never force-add private files.
- If you find a possible secret, report only its location and purpose. Exclude it from new commits, flag any exposed credential for revocation or rotation, and agree on cleanup before rewriting history.
