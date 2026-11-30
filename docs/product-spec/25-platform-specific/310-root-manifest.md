# 25. Root package manifest and script groups (wrap-up)

The root `package.json` is the single command surface for the whole monorepo. Entries here spec the manifest and its script groups; the tools the scripts call have their own entries (cross-referenced).

### PLAT-1906 Root package manifest contract

What it does: Root `package.json`: private workspace root `learning-hub` at 0.1.0, MIT, `workspaces: [packages/*, apps/*]`, `engines.node >= 24`. Declares the lint-staged map (PLAT-1916) and carries the entire script surface as workspace delegations; no runtime code lives at the root. The lockfile (package-lock.json) is deliberately out of spec scope.

Repo placement: `package.json` (root).

Rules:

- Every script delegates to a workspace (`--workspace`/`--workspaces --if-present`) or a node/tsx script file; the root itself builds nothing.
- Node >= 24 is the floor; CI and local agree on it.
- The root stays private: nothing here is published.

Acceptance:

- [x] Workspaces cover packages/* and apps/*
- [x] engines.node >= 24
- [x] Scripts delegate; no root-level build logic

Baseline: Implemented. Root manifest shipped.

Dependencies: DISC-1403 Web app package manifest contract (the main delegate).

Notes: Workspaces + delegation is what makes one repo serve web, native, MCP, CLI, and server targets.

### PLAT-1907 Dev and build script group contract

What it does: The dev/build scripts: `dev` and `build` delegate to @learning-hub/web; `build:packages` builds core, db, ai-adapters, and cli in dependency order; `worker:deploy` delegates the deploy to @learning-hub/worker.

Repo placement: `package.json` scripts block (root).

Rules:

- build:packages order is dependency order: core and db before the consumers.
- Per the repo's documented owner rule (recorded descriptively), builds run in CI; these scripts exist for CI and release flows.

Acceptance:

- [x] dev/build delegate to the web workspace
- [x] build:packages covers all four buildable packages in order
- [x] worker deploy routed through its workspace

Baseline: Implemented. Dev/build scripts shipped.

Dependencies: PLAT-1906 Root package manifest contract.

Notes: The web build's two-target behavior lives in DISC-1301, not in these one-line delegations.

### PLAT-1908 Test and check script group contract

What it does: The quality-gate scripts: `test` runs every workspace test (`--workspaces --if-present`), `test:e2e` runs the e2e tier through vitest.e2e.config.mjs (PLAT-1901), `test:ui` delegates the Playwright smoke suite to the web workspace (DISC-1365), `coverage` fans out the same way, `typecheck` runs workspace typechecks plus `tsc -p tests/e2e/tsconfig.json` (PLAT-1917), `lint` is eslint over the repo (PLAT-1899), `format`/`format:check` are prettier write/check (PLAT-1912), and `check` chains typecheck + lint + check:scripts + test as the full local gate.

Repo placement: `package.json` scripts block (root).

Rules:

- `check` is the composed gate; its order is typecheck, lint, script validation, then tests.
- `--if-present` keeps workspaces without a script from failing the fan-out.

Acceptance:

- [x] test/coverage fan out across workspaces with --if-present
- [x] typecheck includes the e2e tsconfig pass
- [x] check chains the four gates in order

Baseline: Implemented. Test/check scripts shipped.

Dependencies: PLAT-1901 vitest e2e config contract; PLAT-1917 E2E tsconfig contract; DISC-1365 Test runner configs contract.

Notes: Per the documented owner rule (recorded descriptively), tests execute in CI, not locally.

### PLAT-1909 Native and Tauri script group contract

What it does: The native-target scripts: `app:dev`/`app:build` delegate to @learning-hub/native; `android:dev`/`android:build` run scripts/tauri-android.mjs (DISC-1297, build with --apk); `web:tauri` runs scripts/tauri-web.mjs build (PLAT-1293); `preview:tauri` serves the static export with scripts/serve-static.mjs on port 4173 (PLAT-1291).

Repo placement: `package.json` scripts block (root); the script files under `scripts/`.

Rules:

- Android builds go through the env wrapper, never a bare tauri call.
- preview:tauri serves the exact bundle Tauri ships (.next-tauri), not a dev server.

Acceptance:

- [x] Android scripts routed through tauri-android.mjs
- [x] web:tauri and preview:tauri pair the export with its static server
- [x] Native workspace delegation for app:dev/app:build

Baseline: Implemented. Native/Tauri scripts shipped.

Dependencies: PLAT-1291 Static export dev server contract; PLAT-1293 Tauri web build wrapper contract; DISC-1297 Tauri Android env wrapper contract.

Notes: These six scripts are the whole desktop/mobile command surface.

### PLAT-1910 Tool script group contract

What it does: The remaining root scripts: `db:push`/`db:seed` delegate to @learning-hub/db; `mcp`, `cli`, and `serve` run the respective app entries through tsx (apps/mcp, apps/cli, apps/server); `new:feature` runs scripts/new-feature.mjs; `docs:curriculum` runs scripts/gen-curriculum-docs.ts (DISC-1293); `check:scripts` runs scripts/check-package-scripts.mjs; `prepare` installs the husky hooks (PLAT-1916).

Repo placement: `package.json` scripts block (root).

Rules:

- Agent-surface entries (mcp, cli, serve) run through tsx with no build step.
- prepare keeps hook installation automatic on npm install.

Acceptance:

- [x] db scripts delegate to the db workspace
- [x] mcp/cli/serve run through tsx
- [x] prepare wires husky

Baseline: Implemented. Tool scripts shipped.

Dependencies: DISC-1293 Curriculum docs generator contract; PLAT-1916 Husky hooks contract.

Notes: check:scripts is itself gated by the `check` chain (PLAT-1908), so script drift fails the gate.

---

_Batch 180, file 1 of 3. Entries PLAT-1906 through PLAT-1910. Sources: root package.json (full), 2026-11-29._
