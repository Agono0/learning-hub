# Learning HUB — E2E Testing Infrastructure

## Overview

This document specifies the end-to-end (E2E) testing infrastructure for Learning HUB. The test harness implements an opaque-box, requirement-driven strategy verifying all external surfaces of the system without coupling tests to internal implementation details:

- **REST API Routes** (`apps/web/app/api/**`) — Next.js App Router route handlers invoked directly via Web Standard Request/Response contracts.
- **Terminal CLI** (`apps/cli/src/**`) — Subprocess execution of the terminal study assistant verifying CLI output formats, ASCII panels, and exit codes.
- **Model Context Protocol (MCP)** (`apps/mcp/src/**`) — Stdio JSON-RPC 2.0 transport client testing MCP tool registration, argument schema validation, and tool execution.
- **Database & Storage Layer** (`packages/db/src/**`) — SQLite pragmas (`foreign_keys = ON`, `journal_mode = WAL`), analytical views (`v_true_retention`, `v_daily_reviews`, `v_xp_daily`), and schema integrity.
- **Browser UI Smoke Suite** (`apps/web/tests/ui/**`) — Real headless Chromium driving the Next.js frontend, app shell, review flows, and backup restore via Playwright (`npm run test:ui`).

---

## Architecture & Framework

### Test Runner

- **Runner**: Vitest `v5.1.0` in Node.js environment.
- **Configuration**: `vitest.e2e.config.mjs` at the project root.
- **Execution Mode**: `fileParallelism: false` ensures strictly sequential test suite runs, preventing SQLite file lock contention on Windows while maintaining sub-second execution speeds per file.

### Process & Database Isolation

Each test file runs with zero mutation to the developer database (`data/learning-hub.db`):

1. **Pre-Test Checkpoint**: The base template database is WAL-checkpointed via `PRAGMA wal_checkpoint(TRUNCATE)`.
2. **Ephemeral Clone**: Before module imports execute, `tests/e2e/helpers/setup.ts` creates a unique isolated database file (`data/test-dbs/test-file-<pid>-<timestamp>-<rand>.db`).
3. **Environment Injection**: `process.env.LEARNING_HUB_DB` is set to the clone's absolute path, pointing `@learning-hub/db` and all child processes to the ephemeral database.
4. **Automated Teardown**: An `afterAll` hook closes database handles and purges the ephemeral `.db`, `-wal`, and `-shm` files.

---

## Directory Layout

```
tests/e2e/
├── helpers/
│   ├── setup.ts              # Global test file setup, DB cloning, and teardown
│   ├── test-db.ts            # Context factory for custom isolated SQLite instances
│   ├── api-client.ts         # Next.js App Router route caller (Request/Response bridge)
│   ├── cli-runner.ts         # Subprocess runner for `apps/cli/src/index.ts`
│   ├── mcp-client.ts         # Full JSON-RPC 2.0 stdio client for `apps/mcp/src/index.ts`
│   └── rows.ts               # Row verification and DB assertion utilities
├── tier1-features/           # Feature Coverage (happy path across every subsystem)
│   ├── db-integrity.test.ts
│   ├── api-decks-cards.test.ts
│   ├── api-review.test.ts
│   ├── api-notes-ideas-graph.test.ts
│   ├── api-focus-goals-habits.test.ts
│   ├── api-curriculum-analytics-reading.test.ts
│   ├── cli-commands.test.ts
│   ├── mcp-tools.test.ts
│   └── curriculum-agents.test.ts
├── tier2-boundaries/         # Boundary limits, negative values, corner cases
│   ├── boundary-validation.test.ts
│   ├── backup-roundtrip.test.ts
│   ├── sync-api.test.ts
│   └── import-apkg.test.ts
├── tier3-combinations/       # Pairwise cross-feature interactions & defect verifications
│   ├── cross-feature.test.ts
│   ├── world-economy.test.ts
│   ├── dialectic-flow.test.ts
│   ├── workload-rebalance.test.ts
│   ├── palace3d-crud.test.ts
│   └── images-flow.test.ts
└── tier4-scenarios/          # Complete real-world multi-step learner workflows
    ├── application-scenarios.test.ts
    └── ai-streaming.test.ts
```

---

## Test Tiers

### Tier 1: Feature Coverage

Validates the primary functional behavior of each subsystem:

- `db-integrity.test.ts`: WAL mode, foreign keys enforcement, analytical views, and table existence.
- `api-decks-cards.test.ts`: Decks CRUD, card multi-format authoring (Basic, Cloze, Typein, MCQ), bulk import (`PUT ?bulk=1`), card suspension, and deletion.
- `api-review.test.ts`: Review queue session builder (`GET /api/review`), FSRS review grading (`POST /api/review`), and retention/due forecast statistics (`GET /api/review/stats`).
- `api-notes-ideas-graph.test.ts`: Markdown notes with wikilinks, idea inbox capture, idea combinatorial evolution (`POST /api/ideas/evolve`), and graph rendering (`GET /api/graph`).
- `api-focus-goals-habits.test.ts`: WOOP goals, Pomodoro focus sessions, friction distraction logging, habits creation, and daily habit check-ins.
- `api-curriculum-analytics-reading.test.ts`: Curriculum course trees, lesson completion XP, learning analytics datasets, reading library ingestion, highlight extraction/triage, achievements catalog, and user settings.
- `cli-commands.test.ts`: Subprocess execution of `learning-hub` CLI: `capture`, `today`, `stats`, `quote`, and command panel.
- `mcp-tools.test.ts`: MCP stdio protocol validation: `idea_create`, `idea_search`, `note_create`, `review_stats`, `quote_random`, `card_generate`.

### Tier 2: Boundary & Corner Cases

Validates input sanitization, error handling, and resource limits:

- Missing / whitespace required strings (e.g. empty deck name, empty goal wish).
- Invalid card schemas (missing cloze markers, out-of-bounds MCQ correctIndex).
- Numeric bounds (focus minutes <= 0 or > 600, review limit clamping 1–100).
- HTTP error statuses: 400 Bad Request, 404 Not Found (non-existent IDs), 409 Conflict (duplicate deck names).
- Extreme payloads: 30,000+ character notes, KaTeX mathematical formulas (`\int_{-\infty}^{\infty} e^{-x^2} dx`), multi-byte Unicode, and emojis.

### Tier 3: Cross-Feature Combinations

Validates state transitions spanning multiple subsystems:

- **Review Cascade**: A single review call atomically updates Card FSRS metrics, appends Revlog entry, awards XP, updates Streak, and updates Elo rating/mastery events for associated skills.
- **Outliner Bullet-to-Card**: Bullet conversion links `noteId`, `bulletId`, and `cardId`, and re-conversion regenerates the card without duplication.
- **Knowledge Graph Interconnection**: Note creation with wikilinks forms bidirectional edges in the graph API.
- **Focus & Friction**: Completed focus sessions capture distraction friction events and award focus XP.
- **Regression Audits**: Pins the fixed hardening behaviors — streak persistence across review sessions, foreign-key cascade when deleting reading sources with attached highlights, and bullet-to-card content schema validation.

### Tier 4: Real-World Application Scenarios

Simulates realistic end-to-end user workflows:

1. **Accelerated Learner Lifecycle**: Deck creation -> Multi-format flashcard authoring -> Review session grading (Again, Good, Easy) -> FSRS interval progression -> Streak/XP growth -> Analytics review -> Achievements live check.
2. **Zettelkasten Research Synthesis**: Seed idea capture -> Cross-concept evolution into hybrid offspring -> Permanent concept note drafting -> Graph cluster verification.
3. **Deep Work & Distraction Defense**: WOOP goal setting -> Pomodoro session initiation -> Resisted distraction friction logging -> Session completion -> MCP focus summary verification.

---

## Scan Tests: A Green Has to Be Able to Fail

Some checks cannot exercise behaviour: the thing that goes wrong needs a database, a browser, or a
render this checkout does not have. Those become **scan tests** - a source check that asserts a shape
is present, or that a wrong shape is gone from a family of files. They are useful and this repository
has several. They also fail in a way nothing else does: a scan that matches nothing passes.

The rule: **run a new scan against the tree where the defect is present, and watch it fail.**

Two ways a scan goes quiet, both seen in one night:

- **The pattern is narrower than the code.** A scan for `apiGet(` misses `apiGet<Shape>(`, because the
  transport helpers are generic. It found nothing, and "found nothing" read as "there is nothing".
- **The scan and its pins disagree.** When a per-file pin fails and the scan beside it passes, the
  scan is wrong. The pin is the redundant half, not the broken one. That asymmetry is the cheapest
  signal there is that a scan's pattern does not describe the code.

A scan is a claim that absence is meaningful, so it has to be checked where the thing is present. A
green from a scan that has never been red is not evidence; it is a test that cannot fail.

## Claims About the Repository: Main Is All You Have

The same failure in another costume, and it cost three duplicate branches in one night.

A clone that has only fetched `main` cannot see a remote branch, and an unfetched branch looks
exactly like a missing object. So `git cat-file -e <sha>` failing, or a grep of the tree finding
nothing, says something about **main** and nothing at all about the repository.

- Before claiming a commit, a branch or a fix does not exist, run `git ls-remote origin` or fetch all
  refs. "Not in my clone" is not "not in the repository".
- Before opening a PR for an issue, list the remote heads and look for the issue number or the same
  intent. If a branch already does the work, say so on the issue and let that branch be the fix; a
  second implementation costs a reviewer a comparison and adds nothing.
- Claims about `main` are safe, because `main` is what a main-only clone has.

Both rules here are the same rule: **a check narrower than the claim it supports is not evidence.**

---

## Test Execution Commands

```bash
# Run the entire E2E test suite (all tiers)
npm run test:e2e

# Or through vitest directly, with the same config
npx vitest run --config vitest.e2e.config.mjs

# Run a specific tier (the path is passed through the npm script)
npm run test:e2e -- tests/e2e/tier1-features/
npx vitest run --config vitest.e2e.config.mjs tests/e2e/tier2-boundaries/
npx vitest run --config vitest.e2e.config.mjs tests/e2e/tier3-combinations/
npx vitest run --config vitest.e2e.config.mjs tests/e2e/tier4-scenarios/

# Run a specific test suite
npm run test:e2e -- tests/e2e/tier1-features/api-review.test.ts

# Run the Playwright browser UI smoke suite
npm run test:ui
```

---

## Rendering a component in another language

An English render cannot reach an ICU plural block. English lanes register as plain strings with
`{count}` interpolation, so any selector value renders; Arabic ships the same key as a plural
selector, and `packages/core/src/i18n/plural.ts` throws unless the selector is a finite number.
A component that hands a string to a plural key therefore renders fine in English and crashes for
an Arabic reader, which is how `planner.day.closeFlagged` reached production (`CloseDaySheet`, fixed
in #3713). Every test in `apps/web/tests` rendered in English, so none of them could see it.

`apps/web/tests/support/render-in-locale.tsx` makes the first render happen in Arabic:

```ts
import { renderInLocale } from './support/render-in-locale'

const out = renderInLocale('ar', React.createElement(CloseDaySheet, { items }))
expect(out).toContain(createTranslator('ar').t('planner.day.closeFlagged', { count: 3 }))
```

It works on the server, with no DOM: the Arabic catalog is already registered for the suite
(`tests/setup/i18n-catalogs.ts`), and the helper primes the stored-language map that
`useStoredSetting` starts from, so the component's *first* render asks for Arabic. It resets to
English afterwards, so it cannot leak into the next test.

Assert against the catalog the component reads (`createTranslator('ar').t(...)`), never against a
typed-out Arabic string. `scripts/plural-args-baseline.json` lists the call sites that still hand a
plural message something other than a number; each one is a crash waiting for an Arabic reader, and
each file that already has an SSR test can gain this assertion in three lines.

## UI Smoke Suite (Playwright)

The browser-level UI smoke suite tests high-level page navigation, shell loading, and core interactive flows in a headless Chromium instance:

- **Location**: `apps/web/tests/ui/smoke.spec.ts`
- **Execution Script**: `npm run test:ui` (delegated via root `package.json` to `@learning-hub/web`)
- **Server Lifecycle**: Playwright config automatically launches the Next.js production build (`next start -p 3000`) or development server, waiting on `http://localhost:3000` readiness before running tests.
- **CI Integration**: Wired into `.github/workflows/ci.yml` under three jobs — `ui` (four
  Playwright shards), `ui-dev-share` and `ui-dev-a11y` — installing the Chromium browser binary and
  archiving test artifacts and screenshots on failure. CI runs on a push to `main` and on manual
  dispatch only, so this suite does not run on a pull request; see [`ci.md`](ci.md).
