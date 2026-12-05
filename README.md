<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/brand/banner-dark.png">
  <img src="docs/assets/brand/banner-light.png" alt="Learning HUB: learn anything, keep it for good" width="100%">
</picture>

**A local-first learning workspace: spaced repetition, courses, reading, notes and practice studios over one SQLite file.**

Spaced repetition (FSRS-6) · courses with mastery gates · reading and annotation · notes, pages and databases ·
practice studios · exam simulation · focus sessions and tasks · an MCP server, a CLI and a headless REST API over
the same engine.

[![CI](https://github.com/Agono0/learning-hub/actions/workflows/ci.yml/badge.svg 'CI status, main only')](https://github.com/Agono0/learning-hub/actions/workflows/ci.yml)
[![License: Proprietary](https://img.shields.io/badge/License-Proprietary-red.svg 'Proprietary, all rights reserved')](./LICENSE)
[![Node](https://img.shields.io/badge/node-%E2%89%A524-blue 'Node 24 or newer')](https://nodejs.org)

[Quick start](#quick-start) · [What is in the tree](#what-is-in-the-tree) · [Agent surfaces](#agent-surfaces-mcp-cli-and-rest) ·
[Checking your work](#checking-your-work) · [Documentation](#documentation)

</div>

---

## What this is

Learning HUB is a study app that grew into a workspace, and the tree is the honest description of it: 287 page
routes and 1,054 API route handlers under `apps/web/app`, 606 table declarations and 424 numbered migrations (the
highest numbered 713) in `packages/db`, 274 MCP tools and 94 CLI commands over the same engine.

The spine is still one card, graded once. Every surface calls `executeReview()` in
`packages/db/src/review-service.ts`: one transaction updates the FSRS card, appends to `revlog`, awards XP, moves
the streak and writes the Elo/BKT mastery event, then emits `review.completed` on the core event bus. The web app,
the headless server, the MCP server and the CLI all drive that one path, which is why the same grade produces the
same outcome from any of them.

Around that spine the tree holds:

- **Review** (`/review`, `/decks`, `/cards`, `/review-ahead`): FSRS-6 scheduling with a 21-parameter optimizer, a
  card linter, cloze and the other card formats, interleaved sessions, and Anki import and export.
- **Courses** (`/courses/**`, `/course-authoring`, `/curriculum`): a catalogue, question banks, lessons, a
  gradebook, placement, certificates and mastery gates, authored by hand or generated from a topic or a PDF.
- **Reading** (`/reading/**`): a library, highlights, ink annotation, split view, and triage into cards.
- **Notes and pages** (`/notes/**`, `/pages/**`, `/databases`, `/graph`): a page tree with a block editor,
  databases, backlinks, a knowledge graph and print layouts.
- **Practice studios** (`/practice-studio`, `/cognitive-load`, `/knowledge-space`, `/metacognition`,
  `/complex-problem-solving`, `/palace`, `/arena-3d` and the rest of the studio routes): the research-backed
  exercises that are not plain flashcards.
- **Exams** (`/exam-sim/**`, `/exam-prep`): timed sittings, papers, dates, disputes and results.
- **Focus and tasks** (`/focus`, `/tasks`, `/planner`, `/weekly`): a focus timer with a friction gate, a task
  domain, and a plan for the day.
- **Groups** (`/leagues`, `/shared`, `/collections`, `/marketplace`): shared decks and courses, leagues and study
  rooms.

Two maps of the same tree: `docs/learning-science.md` ties each technique to the code that implements it, and
`docs/product-spec/00-README.md` is the product backlog, one ID per feature with the files it touches.

## See it

The default palette is **Atelier**: warm cream canvas, clay-coral accent and a serif display face for headings, with
a matching dark mode. Six more palettes live in `apps/web/src/lib/palettes.ts` (Calm, Forest, Ocean, Sunset,
Blossom, Midnight) and are picked under Settings. The shots below come from a production build through
`scripts/readme-shots.mjs`.

<table>
  <tr>
    <td width="50%"><img src="docs/assets/screenshots/dashboard-light.png" alt="Dashboard, light"><br><b>Dashboard</b></td>
    <td width="50%"><img src="docs/assets/screenshots/dashboard-dark.png" alt="Dashboard, dark"><br><b>Dark mode</b></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/assets/screenshots/review-light.png" alt="Review"><br><b>Review</b></td>
    <td width="50%"><img src="docs/assets/screenshots/courses-light.png" alt="Courses"><br><b>Courses</b></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/assets/screenshots/decks-light.png" alt="Decks and cards"><br><b>Decks and cards</b></td>
    <td width="50%" align="center"><img src="docs/assets/screenshots/dashboard-phone.png" alt="Dashboard on a phone" height="420"><br><b>Phone</b></td>
  </tr>
</table>

More screens (focus, notes, settings, the extension) are in [`docs/assets/screenshots/`](docs/assets/screenshots/).

## Quick start

Requirements: **Node ≥ 24** and **Bun ≥ 1.4.5**. Both are declared in the root `package.json` (`engines`, and
`packageManager: bun@1.4.5`). The root scripts dispatch through `bun run --filter`, so Bun has to be on `PATH` even
though `npm install` installs the dependencies.

```bash
git clone https://github.com/Agono0/learning-hub.git
cd learning-hub
npm install
npm run db:push    # create or refresh the SQLite schema
npm run db:seed    # quotes, achievements, defaults (idempotent)
npm run dev        # http://localhost:3000
```

The database is one file, `data/learning-hub.db`. `packages/db/src/paths.ts` resolves it: `$LEARNING_HUB_DB` when
set, otherwise the repo root that holds the workspace `package.json`, then `data/learning-hub.db`. The test suites
never touch it: each E2E file clones it into `data/test-dbs/` before its imports run and deletes the clone after.

## What is in the tree

```
learning-hub/
├── apps/
│   ├── web/         Next.js 16 App Router: the UI and the REST API under app/api/**/route.ts
│   ├── server/      headless REST server on node:http, no framework
│   ├── mcp/         MCP stdio server: 274 tools in 33 modules
│   ├── cli/         terminal client: 94 commands
│   ├── native/      Tauri 2 shell: Windows installer and per-ABI Android APKs
│   ├── extension/   browser extension: quick-add, save-to-read, Max Focus capture
│   └── worker/      Cloudflare Worker: study rooms, boss raids, public library, presence
├── packages/
│   ├── core/        pure domain logic, the event bus, the plugin loader (no I/O, no AI SDK)
│   ├── db/          better-sqlite3 + drizzle: schema, migrations, the one review service
│   └── ai-adapters/ the only package allowed to import the AI SDK
├── plugins/         loaded by every host at boot; example-echo is the reference
├── tests/e2e/       opaque-box E2E suite, tiers 1 to 4
├── scripts/         repo guards, generators, build and release helpers
└── docs/            the docs index, the product spec, decisions, research
```

The dependency rule holds: `apps/*` imports the packages, `packages/db` and `packages/ai-adapters` import `core`,
`plugins/*` import `core` only, and `core` imports neither the database nor an AI SDK (test-enforced). Multi-row
writes go through `withTransaction` or the review service; nothing else writes SQLite.

## Agent surfaces: MCP, CLI and REST

```bash
npm run mcp     # MCP stdio server
npm run cli -- today
npm run serve   # headless REST API
```

For Claude Desktop or any MCP client, point at your clone:

```json
{
  "mcpServers": {
    "learning-hub": {
      "command": "node",
      "args": ["--import", "tsx", "<absolute path to your clone>/apps/mcp/src/index.ts"]
    }
  }
}
```

On Windows never spawn bare `npx`; use `node --import tsx <absolute path>`. The server registers 274 tools from
`apps/mcp/src/tools/*` plus whatever the loaded plugins contribute, and three resources: `idea://{id}`,
`note://{id}` and `graph://overview`. Inspect it with
`npx @modelcontextprotocol/inspector node --import tsx apps/mcp/src/index.ts`.

AI is optional. `none` is the default provider, and every AI feature carries a manual alternative; a test enforces
that pairing. When you do configure a provider, the registry covers Anthropic, OpenAI, Google, any
OpenAI-compatible endpoint, a local Ollama, and a `custom-endpoint` HTTP contract, or you can use the copy-paste
prompt transport with no provider at all. `docs/ai-providers.md` has the details.

## The other shells

- **Desktop and Android**: `npm run app:dev` runs the Tauri shell on Windows, `npm run android:dev` the Android one.
  Data lives in OPFS, scoped to the app. `docs/native.md` covers the shells and the hub worker.
- **Browser extension**: `apps/extension` builds the companion for quick-add, save-to-read and Max Focus friction
  capture.
- **Cloudflare Worker**: `npm run worker:deploy` ships the worker that serves live study rooms, boss raids, the
  public library and presence. `docs/worker-self-hosting.md` is the self-hosting guide.
- **Plugins**: a plugin is one `setup(ctx)` function that reacts to events or contributes MCP tools and CLI
  commands. Drop a folder in `plugins/` or publish it; `docs/plugins.md` has the contract and the event catalog.
- **New feature scaffold**: `npm run new:feature -- my-feature --title "My Feature" --group Discipline` generates the
  core module, the handler, the route, the page and the wiring.

## Checking your work

There is **no CI on a pull request** in this repository. `ci.yml` and `native-check.yml` trigger on a push to `main`
only, so nothing verifies a branch but the person who opened it. Run the local gate and say in the PR what you ran:

```bash
npm run typecheck      # every workspace's tsc --noEmit, plus tests/e2e
npm run lint           # ESLint
npm run format:check   # Prettier, printWidth 100
npm run verify:changed # the typecheck and the tests that cover the files the branch changed
```

`npm run check` chains the whole static set (typecheck, lint, the repo guard scripts, spec and test hygiene, supply
chain) and then the unit tests. It is not the local gate; read it in `package.json` for the current list.

Tests run per workspace and per file. There is no root vitest config, so a bare `npx vitest run` from the root uses
the 5 s default and skips the package aliases:

```bash
npm test --workspace @learning-hub/core
npm test --workspace @learning-hub/web -- tests/<file>.test.ts
npm run test:dom --workspace @learning-hub/web
npm run test:e2e -- tests/e2e/tier1-features/api-review.test.ts
npm run test:ui --workspace @learning-hub/web -- tests/ui/<spec>.spec.ts
```

A whole-tree typecheck needs more memory than a small machine has. Run this for a measured, scoped one, and treat a
compiler killed at exit 137 as `did-not-fit`, never green:

```bash
bash scripts/project-partition-tsc.sh apps/web --buckets=6
```

`docs/working-on-this-repo.md` is the page to read before opening a PR: the commands that work today, the generated
files that fail a test after the merge, and the traps that make a check silently not run.

What the workflows actually do:

- `ci.yml` runs on a push to `main` and on manual dispatch: static checks (typecheck, lint, format, commitlint), the
  repo guards, the anonymous-caller and honest-refusal route checks, unit tests and DOM tests.
- `release-ci.yml` runs on a `v*` tag or by hand and holds the rest: production build, static export, a real page
  render, the Playwright suites, production checks and a route sweep.
- `native-check.yml` compiles the Rust shell on `main` pushes that touch it. `native.yml` builds the Windows
  installer and the per-ABI Android APKs on a version tag or by hand.
- `nightly.yml` (delta OTA release), `promote.yml` (channel promotion) and `readme-screenshots.yml` are manual only.

## Documentation

- [`docs/README.md`](docs/README.md): the docs index, and the place to start.
- [`docs/working-on-this-repo.md`](docs/working-on-this-repo.md): the commands that work, the scoped typecheck, the
  generated files that bite.
- [`docs/verifying-your-work.md`](docs/verifying-your-work.md): what a verification step looks like when it did not
  actually run.
- [`docs/learning-science.md`](docs/learning-science.md): technique to code map, with the primary sources.
- [`docs/PLAN-RESEARCH.md`](docs/PLAN-RESEARCH.md): the research baseline behind the features.
- [`ARCHITECTURE.md`](ARCHITECTURE.md): the monorepo, the canonical review pipeline, the event bus.
- [`docs/ENGINE-REFERENCE.md`](docs/ENGINE-REFERENCE.md): the verified third-party APIs and the repo conventions.
- [`docs/TEST_INFRA.md`](docs/TEST_INFRA.md): the test pyramid and the E2E harness.
- [`docs/contracts.md`](docs/contracts.md): the stable interfaces (deps, repos, handlers, transport, AI, plugins).
- [`docs/ai-providers.md`](docs/ai-providers.md), [`docs/plugins.md`](docs/plugins.md),
  [`docs/api-server.md`](docs/api-server.md), [`docs/native.md`](docs/native.md),
  [`docs/share-channels.md`](docs/share-channels.md): one page per extension point.
- [`docs/adr/README.md`](docs/adr/README.md): architecture decision records.
- [`docs/decisions/DECISIONS.md`](docs/decisions/DECISIONS.md): the append-only decision log, including the rule that
  CI runs on `main` only.
- [`docs/ui-design-signature.md`](docs/ui-design-signature.md): the design language and its tests.
- [`CHANGELOG.md`](CHANGELOG.md): what shipped when.

## Contributing

Read [`CONTRIBUTING.md`](CONTRIBUTING.md) for the standards (strict TypeScript, zod at every boundary, JSDoc on
exports, transactional writes) and [`AGENTS.md`](AGENTS.md) for the operating rules. Branches and pull requests
only: one logical change per commit, Conventional Commits (commitlint-enforced), and a PR body that says what you ran
and what you did not.

Every lane commits as `Agono-TOKENMAXXING <Agono0@users.noreply.github.com>`; `scripts/check-commit-identity.mjs`
runs in the hooks and refuses anything else.

## License

Copyright © 2026 Abdelrhman Mohamed. All rights reserved.

This repository is **proprietary**. No licence is granted to anyone: no copying, no modification, no
redistribution, no derivative works, no commercial use, no sublicensing, and no use of the source to train, fine-tune
or evaluate machine-learning models. The full terms are in [LICENSE](./LICENSE). Third-party components keep their
own licences; see [THIRD-PARTY-NOTICES.md](./THIRD-PARTY-NOTICES.md).

This repository is public, and GitHub's terms let anyone fork a public repository regardless of its licence. The
licence governs what a person may do with the code; it does not stop a fork existing on GitHub, and it cannot
withdraw rights already granted on earlier versions published under MIT.
