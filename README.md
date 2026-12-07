# Learning HUB

A study app that runs on your own machine. One SQLite file holds your decks, review history, courses,
notes and settings, and every surface reads that same file: the web app, the Windows and Android apps,
the CLI, the headless REST server, and an MCP server an AI agent can drive.

The scheduling engine is FSRS-6 (through `ts-fsrs` 6). Around it sit courses and curricula, notes and
reading capture, focus sessions, tasks, habits and a set of practice studios that each implement one
technique from the learning literature. Nothing leaves the machine by default: sync, AI providers,
telemetry and published channels are each opt-in, and telemetry is off (`privacy.telemetry` in
`packages/core/src/settings/study-defaults.ts`).

It is built for one learner on their own computer. There is no account service and no hosted
deployment: the app is the server. Workspaces, members, roles and per-workspace permissions exist for
people who share a hub, and a second device can pair with the first, but the owner of the database is
the person sitting at it.

## See it

The default palette is **Atelier**: a warm cream canvas, a clay-coral accent and a display face for
headings, with a matching dark mode. Six more palettes live in `apps/web/src/lib/palettes.ts` (Calm,
Forest, Ocean, Sunset, Blossom, Midnight) and are picked under Settings. The shots below come from a
production build through `scripts/readme-shots.mjs`.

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

## What it does today

The navigation model in `apps/web/src/components/nav.ts` is the honest list of surfaces: 159 entries in
five groups, and every entry is a real page. The shape of it:

**Learn.** The daily loop. `/review` runs a session over decks (FSRS-6 scheduling, keyboard 1-4
grading, interleaved decks, undo through an append-only revlog). `/decks` is card authoring with
Leitner boxes, tags and filters. `/courses` and `/course-path` are structured curricula with mastery
gates, and the LHCF format (`docs/curriculum/PROMPT.md`) lets any AI write one. `/reading` turns
articles into highlights and cards, `/chunks` and `/resurface` handle sentence-level practice and
resurfacing, and `/exam-prep`, `/readiness` and `/exam-sim` cover exam work.

**Practice studios.** 40 pages, one per technique: metacognition and calibration, generation, dual
coding, self-explanation, interleaving, cognitive load, deliberate practice, productive failure, peer
instruction, knowledge space theory, complex problem solving, and so on. Each one records trials the
same way, so they feed analytics and the weakness radar rather than sitting in a silo.

**Explore.** The knowledge side. `/notes` with note paths and wikilinks, `/graph`, `/canvas`,
`/palace` (memory palace, including a 3D view), `/inbox` with rules and digests, `/sources`,
`/shared` for published channels, `/leagues` for competition, `/world` for the 3D space, and `/games`.

**Discipline.** `/focus` with a friction gate, focus goals and a weekly review, plus `/tasks`,
`/schedule`, `/projects`, `/habits`, `/journal` and `/motivation`.

**Create & Analyze.** `/analytics`, `/ideas`, `/quotes`, `/automations`, `/sites` (publish a page
tree), `/exports`, `/backup`, and the settings and security pages (`/permissions`, `/private-vault`,
`/workspace-members`, `/workspace-audit`, `/sessions`, `/telemetry`).

Screenshots of the current UI, generated from a production build by `scripts/readme-shots.mjs`, are in
`docs/assets/screenshots/`.

Two properties hold across all of it. Every grade goes through one function, `executeReview` in
`packages/db/src/review-service.ts`, in one transaction with the revlog, XP and mastery rows, so the
CLI, the MCP tools and the UI cannot drift apart. And every AI feature has a manual mode, enforced by
a test: the app works with the provider set to `none`, which is the default.

## How the pieces fit

| Path                   | What it is                                                                                                                                                         |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `apps/web`             | The Next.js 16 app and the API routes. 287 `page.tsx` files and about 1,050 `route.ts` handlers. The UI talks to the backend only through `src/lib/transport.ts`.  |
| `packages/core`        | Pure domain logic and zod schemas, no I/O and no AI SDK. FSRS, streaks, XP, BKT/Elo, the practice engines, the event bus, the plugin loader, the i18n catalogs.    |
| `packages/db`          | The only code that writes SQLite. `schema.ts` (607 tables), `migrations/` (426 files), `repos/` (392 modules), and `review-service.ts`.                            |
| `packages/ai-adapters` | The only package allowed to import the AI SDK. Anthropic, OpenAI, Google, OpenAI-compatible, Ollama, or any HTTP endpoint through `custom-endpoint`.               |
| `apps/native`          | Tauri 2 shell for Windows and Android. Thin Rust for dialogs, files, HTTP and notifications; the UI is the same web build, exported statically by `tauri-web.mjs`. |
| `apps/mcp`             | MCP server over stdio. 274 MCP tools across 33 modules, all calling the shared repositories.                                                                       |
| `apps/cli`             | Terminal client. 94 built-in commands, dispatched from a generated manifest so `--help` imports nothing.                                                           |
| `apps/server`          | Headless REST server on `node:http`, no framework, same handlers as the web app.                                                                                   |
| `apps/worker`          | Optional Cloudflare Worker for live rooms, boss raids and the public library. Self-hosted; see `docs/worker-self-hosting.md`.                                      |
| `apps/extension`       | Browser extension used by Max Focus to notice the foreground app and capture cards.                                                                                |
| `plugins/`             | Plugin host. A plugin is one `setup(ctx)` function that can add MCP tools, CLI commands or event listeners.                                                        |

Counts above were read from the tree and move with every merge:

```bash
grep -cE '= table\(' packages/db/src/schema.ts        # tables
ls packages/db/src/migrations | grep -cE '^[0-9]{3}-'  # migrations
grep -hoE '\btool\(' apps/mcp/src/tools/*.ts | wc -l   # MCP tools
find apps/web/app -name page.tsx | wc -l               # pages
```

**The dependency rule** is one direction: `apps/*` may import `packages/{core,db,ai-adapters}`,
`db` may import `core`, `ai-adapters` may import `core`, plugins may import `core` and nothing else.
`core` imports no app and no AI SDK. ESLint and `scripts/depcruise-shared.mjs` enforce it.

**Android is the same Tauri project.** `apps/native/src-tauri/gen/android` is the Gradle project
(minSdk 26). `scripts/tauri-android.mjs` wraps `tauri android` so the JDK, the NDK and the release
keystore are found the same way on every machine, and `bun run android:build` produces the signed APKs. That command does not run locally: the nightly and native CI workflows build the signed APKs and upload them as artifacts, and promotion points a channel at an already-signed release without rebuilding.

**Two storage paths, one schema.** On Node (web server, CLI, MCP, headless server) the database is
`better-sqlite3` at `data/learning-hub.db`, resolved by `packages/db/src/paths.ts`. Inside the Tauri
webview there is no Node, so the same handlers run in a Web Worker (`apps/web/src/hub`) over
`sqlite-wasm` on OPFS. That is why handlers may not import `node:*` and why every API route has to be
registered in `apps/web/src/hub/handlers-registry.ts`: an unregistered route works in the browser and
404s in the native app.

## Run it

Requirements: Node 24 or newer, and Bun 1.4.5. The root scripts are `bun run --filter ...`, so Bun has
to be on PATH even if you type `npm run`. Android builds also need a JDK and the Android SDK/NDK
(`scripts/tauri-android.mjs` finds both, and picks Android Studio's bundled JDK when `JAVA_HOME` points
at one Gradle cannot read).

```bash
git clone https://github.com/Agono0/learning-hub.git
cd learning-hub
bun install          # what CI does (bun install --frozen-lockfile)
bun run db:push      # creates data/learning-hub.db
bun run db:seed      # quotes, achievements, defaults; idempotent
bun run dev          # http://localhost:3000
```

`data/learning-hub.db` is your dev database. Tests never touch it: each E2E file clones it into
`data/test-dbs/` first and deletes the clone afterwards.

Other entry points:

```bash
bun run app:dev        # Windows desktop app (Tauri; needs Rust and WebView2)
bun run android:dev    # Android app on a device or emulator
bun run cli -- today   # terminal client
bun run serve          # headless REST server
bun run mcp            # MCP server over stdio
```

To point an MCP client at the clone, use an absolute path and never bare `npx`:

```json
{
  "mcpServers": {
    "learning-hub": {
      "command": "node",
      "args": ["--import", "tsx", "/absolute/path/to/learning-hub/apps/mcp/src/index.ts"]
    }
  }
}
```

## Checks

**What runs on a pull request.** `ci.yml` runs a scoped typecheck and the tests for the files a pull
request changed. `pr-checks.yml` runs three checks in delta mode against the merge base, so only what
the branch added can fail: the route byte budget (`check:route-bytes`), the plural forms check
(`check:plural`) and the render manifest check (`check:render-manifest`). The full run (build,
end-to-end, the Playwright shards, `check:members`) runs on `main` only, and so do the release
workflows.

The local gate (`AGENTS.md` rule 17) is typecheck, lint, format and the tests for what you changed.
Builds do not run locally: `bun run build`, `app:build`, `android:build` and `web:tauri` have no local
gate and are not part of it.

```bash
bun run typecheck                             # every workspace's tsc --noEmit, then tests/e2e
bun run lint                                  # ESLint
bun run format:check                          # Prettier
bun run check                                 # typecheck, lint, repo checks, unit and DOM suites
bun run --filter @learning-hub/core test      # one workspace: core, db, web, cli, mcp or worker
bun run --filter @learning-hub/web test:dom   # happy-dom suite
bun run test:e2e                              # opaque-box suite; one file at a time by design
bun run verify:changed                        # typecheck and tests for the files this branch touched
```

A commit also has to carry the repository's own identity (`Abdelrhman Mohamed
<100796146+Agono0@users.noreply.github.com>`). The pre-commit and pre-push hooks run
`scripts/check-commit-identity.mjs` and refuse anything else, so a fresh clone sets `user.name` and
`user.email` before its first commit.

Three traps, all recorded in `docs/working-on-this-repo.md` and `docs/verifying-your-work.md`:

- The whole-tree typecheck needs more heap than a small machine has. `apps/web` alone peaks around
  1.5 GB; a `packages/core` partition can be killed at 1.7 GB. Use the scoped runner
  (`bash scripts/project-partition-tsc.sh apps/web --buckets=6`) and report a killed cell as
  `did-not-fit` with its peak, never as a pass or a failure.
- There is no root vitest config. `npx vitest run <file>` from the repo root runs with a 5 second
  default timeout and without the package aliases, which reads as a flaky test. Go through the
  workspace script.
- A test file that fails to load is reported as skipped, which looks green. Say how many files failed
  to load.

`docs/known-red-baseline.md` is a snapshot of one full run, not a standing exemption.

## Where the design language lives

- `docs/ui-design-signature.md` is the spec of record: identity, design laws, token law, motion.
  `DESIGN.md` is older and loses to it where they disagree.
- Tokens are in `apps/web/app/globals.css`. Components use tokens, never raw colours; a danger colour
  spelled as `bg-red-100` fails the design-law test.
- Palettes are in `apps/web/src/lib/palettes.ts` and `apps/web/src/ui/theme/palettes.json`. Atelier
  (parchment, ink, clay) is the default; Calm, Forest, Ocean, Sunset, Blossom and Midnight ship with it.
- Navigation comes from `apps/web/src/components/nav.ts` only, and a new page also needs a route
  title, a motion blueprint row and both locale keys, or a test fails by route name.
- For UI work by an agent, the load-first skill is `.claude/skills/ui-signature/SKILL.md`.
- The interface is bilingual, English source and Arabic translation, and mirrors under RTL.
  `bun run check:i18n` fails on a key that exists in one catalogue only.

## What is not done

- The product spec (`docs/product-spec/`) is being implemented in slices. `docs/IMPLEMENTATION-STATUS.md`
  is the tracker: bundles 6 (collaboration, history and sync), 7 (permissions, security and the private
  vault) and 8 (learning integration, capture, reading, planning) are listed as open, and entries marked
  `[~]` are partly built. Read it before assuming a page is finished.
- Native releases are manual: `native.yml` runs on a version tag or dispatch, `nightly.yml` on dispatch.
  There is no automatic app release.
- There is no hosting config in this repo (no Dockerfile, no Vercel or Fly config). The web app is meant
  to run on the machine it lives on; the Cloudflare Worker is self-hosted with `wrangler`.
- Some platform limits cannot be designed away: on Windows the secure attention sequence always escapes
  Max Focus, and Android will not install an update silently without Device Owner. Both are written up
  with their mitigations in `docs/LIMITATIONS.md`.
- Documentation drifts. `docs/working-on-this-repo.md` section 6 keeps a list of docs that no longer
  match the tree, and `docs/tech-debt.md` keeps the open engineering debt with evidence.

## Documentation

| Start here                     | What it is                                                     |
| ------------------------------ | -------------------------------------------------------------- |
| `AGENTS.md`                    | The operating manual and the hard rules. Read before changing. |
| `ARCHITECTURE.md`              | Why one codebase serves every target.                          |
| `docs/README.md`               | The docs index.                                                |
| `docs/learning-science.md`     | Technique to code map, with the studies.                       |
| `docs/ENGINE-REFERENCE.md`     | Review pipeline, repositories, event bus.                      |
| `docs/native.md`               | Tauri shell, OPFS, the hub worker.                             |
| `docs/ai-providers.md`         | Provider registry, prompt transport, manual modes.             |
| `docs/plugins.md`              | Plugin contract and event catalogue.                           |
| `docs/api-server.md`           | Headless REST server and webhooks.                             |
| `docs/working-on-this-repo.md` | The commands that work today and the files that bite.          |
| `CONTRIBUTING.md`              | Setup, standards, the pull request path.                       |

## Contributing

Read [`CONTRIBUTING.md`](CONTRIBUTING.md) for the standards (strict TypeScript, zod at every boundary,
JSDoc on exports, transactional writes) and [`AGENTS.md`](AGENTS.md) for the operating rules. Branches
and pull requests only: one logical change per commit, Conventional Commits (commitlint-enforced), and a
pull request body that says what you ran and what you did not.

Every commit is authored as `Abdelrhman Mohamed <100796146+Agono0@users.noreply.github.com>`;
`scripts/check-commit-identity.mjs` runs in the hooks and refuses anything else.

## Licence

Copyright © 2026 Abdelrhman Mohamed. All rights reserved.

This repository is proprietary: no copying, modification, redistribution, derivative works, commercial
use or use to train models. The full terms are in `LICENSE`, and third-party components keep their own
licences in `THIRD-PARTY-NOTICES.md`. Components copied in from component libraries - the motion
primitives under `apps/web/src/components/` - carry their own notices and full licence texts in
[`docs/motion/vendored/NOTICES.md`](./docs/motion/vendored/NOTICES.md). GitHub lets anyone fork a public repository regardless of its
licence; that fork is what the licence governs, not a right it grants.
