# 26. Root markdown docs, group B, plus web app manifests (wrap-up)

Second wrap-up group: the task queue doc, the license, and the small web-app manifest/config files that mirror (never redefine) the base configs.

### DISC-1401 TASKS.md mega-run queue contract

What it does: Root task queue (217 lines) for the delta-OTA / Max Focus lock / SP core parity mega-run. Defines the status markers (`[ ]` open, `[~W1..W3]` claimed, `[x]` done, `[!] blocked`), the claiming discipline (workers claim the first open task whose dependencies are all done and whose files do not overlap an in-flight claim), the LEAD-only shared files list (schema.ts, migrations/index.ts, apps/web/package.json, tauri.conf.json, Cargo.toml, native.yml, settings columns, matrix doc) with worker requests routed through `docs/SHARED_CHANGES.md` (PLAT-1884), and the per-task closeout: tests written, gate green, a handoff doc under `docs/handoffs/` (DISC-1393), status flipped to done. Phase-1 locked decisions are recorded at the top (recorded descriptively).

Repo placement: `TASKS.md` (root).

Rules:

- Shared files are LEAD-only; workers append to SHARED_CHANGES.md instead (recorded).
- A task is not done without its handoff doc under docs/handoffs/.

Acceptance:

- [x] Status markers and claiming rule defined
- [x] LEAD-only shared files list with the SHARED_CHANGES route
- [x] Closeout requirements per task (tests, gate, handoff)

Baseline: Implemented. TASKS.md shipped.

Dependencies: PLAT-1884 Shared changes doc contract; DISC-1393 Handoffs directory contract.

Notes: The queue is process state, not product behavior; spec entries never cite it as authority.

### DISC-1402 License file contract

What it does: Root license file: MIT License, copyright (c) 2026 Learning HUB contributors (21 lines). The web app package manifest carries the matching `"license": "MIT"` field (DISC-1403).

Repo placement: `LICENSE` (root).

Rules:

- MIT text verbatim; year and holder line intact.
- Vendored third-party material keeps its own upstream license notices (the skills collection preserves them per skill, DISC-1406).

Acceptance:

- [x] MIT text with 2026 contributors copyright
- [x] Package manifests agree (MIT)

Baseline: Implemented. LICENSE shipped.

Dependencies: DISC-1406 Skills collection contract (per-skill upstream license preservation).

Notes: Vendored skill licenses live with each skill directory, not in this file.

### DISC-1403 Web app package manifest contract

What it does: `apps/web/package.json` (77 lines): private workspace package `@learning-hub/web` at 0.1.0, MIT. Seven scripts - dev (`next dev`), build (`next build`), start (`next start`), lint (`eslint .`), typecheck (`tsc -p tsconfig.json --noEmit --incremental false`), test (`vitest run`), test:ui (`playwright test`). Dependencies carry the runtime surface: Next 16, React 19, the workspace packages (`@learning-hub/core`, `@learning-hub/db`, `@learning-hub/ai-adapters` as `*`), better-sqlite3 (Node target), @sqlite.org/sqlite-wasm (Tauri target), the Tauri API and plugin set (dialog, fs, haptics, http, log, notification, updater), drizzle-orm, and the UI stack (radix-ui, framer-motion, gsap, katex, lucide-react). `next.config.ts` reads the version field at config time to bake it into the bundle (DISC-1301).

Repo placement: `apps/web/package.json`.

Rules:

- Workspace packages pinned as `*`; the monorepo builds them from source.
- The version field is the single source the build bakes into the bundle; nightly dynamic versions bypass it via version.json at export time (DISC-1301).
- Listed as a LEAD-only shared file in the task queue (DISC-1401, recorded descriptively).

Acceptance:

- [x] Seven scripts matching the documented workflows
- [x] Both database drivers present for the two build targets
- [x] Version field consumed by next.config.ts

Baseline: Implemented. apps/web/package.json shipped.

Dependencies: DISC-1301 Next config contract (version consumer); DISC-1365 Test runner configs contract (the test and test:ui scripts).

Notes: The dependency list is the runtime bill of materials for the web target; the lockfile stays out of spec scope.

### DISC-1404 Web app tsconfig contract

What it does: `apps/web/tsconfig.json` (14 lines): extends `../../tsconfig.base.json` (PLAT-1900) and adds only what the app needs - the Next plugin, `jsx: preserve`, `allowJs`, `incremental`, the path aliases (`@/*` to `./src/*`, `@learning-hub/core` and `@learning-hub/core/*` into `packages/core/src`, `@learning-hub/db` into `packages/db/src`), include of `next-env.d.ts`, all TS/TSX and `.next/types`, exclude of node_modules. The vitest config mirrors these exact paths so route modules resolve identically under the test runner (DISC-1365).

Repo placement: `apps/web/tsconfig.json`.

Rules:

- Extends the base config; never restates a base option with a different value.
- The three path alias groups are the alias contract the vitest config mirrors regex-first.
- Compiler options stay app-local (Next plugin, jsx preserve); shared strictness lives in the base.

Acceptance:

- [x] Extends tsconfig.base.json with app-local additions only
- [x] Alias set covers @/_, core, core/_, db
- [x] Vitest mirror stays in sync (regex-first)

Baseline: Implemented. apps/web/tsconfig.json shipped.

Dependencies: PLAT-1900 Base tsconfig contract; DISC-1365 Test runner configs contract.

Notes: Thin by design; its only real content is the alias map.

### DISC-1405 Web app gitignore contract

What it does: `apps/web/.gitignore`: a single entry, `visual-out/` - the local output directory for visual review artifacts (UX screenshot tool output, DISC-1299), kept out of version control.

Repo placement: `apps/web/.gitignore`.

Rules:

- Generated visual artifacts never commit; the tool writes under visual-out/ by default.

Acceptance:

- [x] visual-out/ ignored

Baseline: Implemented. apps/web/.gitignore shipped.

Dependencies: DISC-1299 UX screenshot tool contract (the artifact producer).

Notes: The root .gitignore carries the shared ignores; this file is app-local only.

---

_Batch 179, file 2 of 3. Entries DISC-1401 through DISC-1405. Sources: heads of TASKS.md, LICENSE, apps/web/package.json, apps/web/tsconfig.json, apps/web/.gitignore, 2026-11-29._
