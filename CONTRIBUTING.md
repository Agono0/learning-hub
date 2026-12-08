# Contributing to Learning HUB

Thanks for considering a contribution! This document covers dev setup, where things live, the code standards every PR is held to, and the paths to contribute a feature, a plugin or an AI provider.

This project is proprietary and all rights are reserved (see [LICENSE](./LICENSE)). Contributions are accepted only on assignment of all rights in them to the copyright holder; opening a pull request is an offer on those terms, and nothing else.

## Dev setup

Requirements: **Node ≥ 24** (CI runs on Node 24), npm 11.

> Toolchain note: the `typescript` module resolves to the TS 6 JS API (`@typescript/typescript6` — TS 7.0 ships no JS API, so linters need the 6.x API side-by-side). You don't have to do anything; this is already wired up in the root manifest.

```bash
git clone <your fork> && cd learning-hub
npm install
npm run db:push    # create the SQLite schema at data/learning-hub.db (optional: ensureSchema self-creates)
npm run db:seed    # quotes + achievements + defaults (idempotent)
npm run dev        # http://localhost:3000
```

Before opening a PR, verify what you can and say what you ran. A pull request gets a path-aware
slice of CI, not the whole pipeline: `pr-checks.yml` runs `check:route-bytes`, `check:plural` and
`check:render-manifest` in delta mode against the merge base, and `ci.yml` carries a pull_request
trigger of its own, so the cheap set - plan, typecheck, lint, format, commitlint, unit and
affected-workspace tests - runs from the moment the PR opens. The production build, e2e and the
browser shards follow when the PR is marked Ready. `check:members` runs on a PR whose plan says code
changed, judged against the base commit so only a red this change added fails. The commands:

```bash
npm run typecheck          # every workspace's tsc --noEmit
npm run lint               # ESLint
npm run format:check       # Prettier
npm test                   # every workspace's unit suite; the root script, slow
```

While you iterate, run the workspace and file you touched instead of the whole set:

```bash
npm run test --workspace @learning-hub/web -- tests/<file>.test.ts
```

### On a small box (2 GB, one CPU)

A box that small can run the checks and the per-file suites, not the whole build. Two things bite:

- **Read `node -v` first.** The root manifest requires Node `>= 24`. A box on v22 gives results that do not mean what a CI run means, whatever the command exits with.
- **Install in two steps.** A single `npm ci --include-workspace-root` on a 1993 MB box is non-deterministic and can die out of memory partway, leaving no `node_modules/.bin` at all. `npx` then fetches the latest release of whatever you asked for, so the toolchain you tested with is not the one in the lockfile. This pair completes:

```bash
npm ci --workspace=@learning-hub/core --include-workspace-root --ignore-scripts
npm install --workspace=@learning-hub/web --include-workspace-root --ignore-scripts
node_modules/.bin/vitest --version   # the lockfile's version, not a fetched one
```

A whole-project `tsc` does not fit in 2 GB: a native TypeScript 7 program over the web closure peaked at roughly 700-870 MB RSS with the rest of the box in use. Typecheck the workspace or the files you changed.

`npm test` is the root script. It runs the `test` script of every workspace in one go and is the slow way
to check one change, so use it when you need the whole set, not while you work on a file.

The E2E suite has its own layout and its own per-file form; `docs/TEST_INFRA.md` and
`docs/working-on-this-repo.md` carry both, and neither is run from the root as a whole suite.

What actually verifies a change here - the per-workspace typecheck, what a killed compiler means,
and why a root `npx vitest run` on an `apps/web` file never loads that file - is in
[`docs/verifying-your-work.md`](docs/verifying-your-work.md).

The `check` script in `package.json` chains the whole static set — typecheck, lint, the repo's guard
scripts, spec and test hygiene, supply chain — and then the unit tests. Read it there for the current
list rather than a copy of it here; it grows. It is not the local gate: run the static three above
plus the per-file tests that cover your change.

A whole-tree typecheck does not fit on a 2 GB machine; `bash scripts/project-partition-tsc.sh`
runs a measured scoped one, and a compiler killed at exit 137 is `did-not-fit`, never green. When no
useful region patterns exist (a project that is one flat directory of many files), the same script
takes `--buckets=<n>` and deals the project's own file list into n partitions, so coverage stays
total; `apps/web` is typechecked that way by `scripts/typecheck-web.sh`. The
exact commands, the timeouts, and the generated files that fail a test after the merge are in
[`docs/working-on-this-repo.md`](docs/working-on-this-repo.md).

The E2E suite never touches your real database: each test file runs against a unique clone under `data/test-dbs/`.

## Workspace map

| Path                   | What it is                                                                                                             | Rules of thumb                                                                                                     |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `packages/core`        | Pure domain logic: FSRS-6 wrapper, BKT/Elo, XP, streaks, card linter, AI prompt library, **event bus + plugin loader** | No I/O, no app imports. Zero AI SDK imports (test-enforced). zod-validate exported shapes.                         |
| `packages/db`          | better-sqlite3 + drizzle-orm schema, canonical review service, transaction helpers, backup                             | Owns every transaction. Writes are atomic and synchronous (`withTransaction`).                                     |
| `packages/ai-adapters` | AI SDK factories: anthropic / openai / openai-compatible / ollama / custom-endpoint                                    | The **only** package allowed to import `ai` / `@ai-sdk/*`. Registers into core's provider registry at import time. |
| `apps/web`             | Next.js 16 App Router UI + REST API (`app/api/**/route.ts`)                                                            | Server components query `db` directly; client islands fetch `/api/...` via TanStack Query.                         |
| `apps/mcp`             | MCP stdio server — the tool groups in `src/tools/`, concatenated into one registry                                     | Tools validate args with zod raw shapes.                                                                           |
| `apps/server`          | Headless REST server over Node `node:http`                                                                             | Same brain, no web framework; zod at every boundary.                                                               |
| `apps/cli`             | Terminal adapter                                                                                                       | Reuses core + db; no direct SQL beyond the shared services.                                                        |
| `tests/e2e`            | Opaque-box E2E harness (API, CLI, MCP, DB)                                                                             | Helpers spawn children as `node --import tsx <path>` — never bare `npx` (Windows-safe, works on Linux CI).         |
| `plugins/`             | Loaded by every host at boot                                                                                           | `example-echo` is the reference.                                                                                   |

`docs/` holds the living docs — start from the [index](docs/README.md): [`ENGINE-REFERENCE.md`](docs/ENGINE-REFERENCE.md) (verified APIs), [`TEST_INFRA.md`](docs/TEST_INFRA.md) (E2E harness), [`learning-science.md`](docs/learning-science.md) (technique → code map), [`PLAN-RESEARCH.md`](docs/PLAN-RESEARCH.md) (the science), [`ai-providers.md`](docs/ai-providers.md), [`plugins.md`](docs/plugins.md), [`api-server.md`](docs/api-server.md). Design rationale lives in [`ARCHITECTURE.md`](ARCHITECTURE.md).

## Code standards

The codebase is held to four hard rules — reviewers will ask for them:

1. **Strict TypeScript.** `tsc --noEmit` must pass in every workspace. No `any` at new boundaries; prefer `unknown` + narrowing or a zod-validated type.
2. **JSDoc on exports.** Every exported symbol carries a JSDoc comment saying what it does and (where it matters) its units and invariants. This is how the codebase documents itself for MCP surfaces and agents.
3. **zod at every boundary.** Anything crossing a trust boundary — HTTP bodies, query params, MCP tool arguments, plugin definitions, AI provider replies — is parsed with zod before use. Route errors should surface zod issue details (`400` + per-field issues), never raw provider errors.
4. **Transactional writes.** Multi-row writes go through `withTransaction` (`packages/db/src/transaction.ts`, `BEGIN IMMEDIATE`) or the canonical review service — never a sequence of bare `db.update`s. Async work happens _before_ the transaction; the bus emits only _after_ the commit.

Also: dates are ISO-8601 strings, `revlog`/`xp_events`/`friction_events`/`elo_events` are append-only, and every AI feature must have a manual mode (test-enforced) so the app works with `provider: 'none'`.

## PR flow

1. Fork / branch off `main` (name it `feat/…`, `fix/…`, or `docs/…`).
2. Keep PRs focused; one feature or fix per PR.
3. Add or extend tests: unit tests in `packages/core/tests` (vitest + fast-check where the logic is mathematical), E2E coverage in `tests/e2e/` for new API/CLI/MCP surfaces.
4. Update docs when you change behavior: the README section, the relevant `docs/*.md`, and [`CHANGELOG.md`](CHANGELOG.md) under _Unreleased_.
5. Verify locally and put the result in the PR body. CI (`.github/workflows/ci.yml`) runs on a push to `main`, not on a pull request, so a PR head is unverified until someone runs the checks on it — see [`docs/working-on-this-repo.md`](docs/working-on-this-repo.md).
6. Open the PR with a short description of _what changed and why_; link the issue it closes (`Closes #123`).

## Contribution paths

### A. Regular feature / bug fix

- **A learning-engine change** (scheduling, gamification math, analytics) belongs in `packages/core` as a pure function with property/unit tests; the DB layer or a route consumes it.
- **A new API surface**: route handler in `apps/web/app/api/**` (zod boundary, `withRoute`), mirrored into `apps/server` when it is a core learning surface, plus an E2E test. A module under `apps/web/src/server/handlers` is only served once an `app/api` route re-exports it, so add that route in the same PR: `npm run check:handler-reachability` fails otherwise.
- **A schema change**: update `packages/db/src/schema.ts`, then `npm run db:push`. Additive columns only for existing tables (see `ensureSchema` for the idempotent migration pattern); never mutate append-only tables.

### B. Plugin (no fork required)

A plugin is one `setup(ctx)` function that can react to events, push MCP tools and push CLI commands — nothing in the kernel changes. Drop it in `plugins/` (or publish it to npm) and every host loads it at boot.

Read [`docs/plugins.md`](docs/plugins.md) for the contract, the event catalog, failure isolation and the test recipe. Start from `plugins/example-echo`. New platform events are added to `HubEventMap` in `packages/core/src/events.ts` and emitted _after_ the fact commits.

### C. AI provider

The AI port (`AIClient`) and its registry live in `packages/core`; the SDK adapters live in `packages/ai-adapters` (the only AI-SDK importer). A new provider is a factory `(settings) => AIClient` registered via `registerAIProvider(name, factory)` — in your own package via npm, or as a PR in `@learning-hub/ai-adapters`.

If you are adding an HTTP service, consider `custom-endpoint` instead — it already speaks a documented envelope and may need no code at all. Every new AI _feature_ (not provider) must be added to `AI_FEATURES` **and** `MANUAL_MODES` — the pair is the contract. Full checklist: [`docs/ai-providers.md`](docs/ai-providers.md).

## Reporting bugs and proposing features

Use the templates under `.github/ISSUE_TEMPLATE/`. Include reproduction steps and what you expected to happen. Security issues are handled separately — see [`SECURITY.md`](SECURITY.md).

## License

This repository is proprietary and all rights reserved: [`LICENSE`](LICENSE) grants no licence to
anyone. By contributing you agree to the terms in it, including the assignment of all rights in
your contribution to the copyright holder.
