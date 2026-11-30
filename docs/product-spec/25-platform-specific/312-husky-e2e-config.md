# 25. Git hooks and e2e tsconfig (wrap-up)

Final wrap-up group: the husky hook pair, the lint-staged map, and the e2e tier's tsconfig.

### PLAT-1916 Husky hooks contract

What it does: `.husky/pre-commit` runs `npx lint-staged`; `.husky/commit-msg` runs commitlint on the message (PLAT-1898). The lint-staged map lives in the root manifest: staged TS/JS/MJS/CJS files get `eslint --fix` then `prettier --write`. Hooks install automatically via the `prepare` script (PLAT-1910).

Repo placement: `.husky/pre-commit`, `.husky/commit-msg`; lint-staged map in root `package.json`.

Rules:

- Staged-file fixes only; the hooks never touch unstaged content.
- The commit message gate is commitlint, matching the repo's conventional-commit history.

Acceptance:

- [x] pre-commit runs lint-staged with the eslint+prettier map
- [x] commit-msg runs commitlint
- [x] prepare installs hooks on npm install

Baseline: Implemented. Husky hooks shipped.

Dependencies: PLAT-1898 commitlint config contract; PLAT-1912 Prettier config contract; PLAT-1899 eslint config contract.

Notes: `.husky/_/` is prettier-ignored (PLAT-1913) as generated husky internals.

### PLAT-1917 E2E tsconfig contract

What it does: `tests/e2e/tsconfig.json`: extends the base config (PLAT-1900) and adds node + vitest/globals types plus the alias map the e2e tier compiles against - `@/*` to apps/web/src, core and core/* into packages/core/src, db and db/* into packages/db/src, and ai-adapters into packages/ai-adapters/src. The root `typecheck` script typechecks this project explicitly (PLAT-1908), so the e2e suite's imports are gate-checked like app code.

Repo placement: `tests/e2e/tsconfig.json`.

Rules:

- Extends the base; adds only types and paths.
- The alias set must resolve every package the e2e tests import; it is a superset of the web app's map (DISC-1404) by the db/* and ai-adapters entries.

Acceptance:

- [x] Extends tsconfig.base.json
- [x] node and vitest/globals types
- [x] Alias map covering web src, core, db, ai-adapters
- [x] Included in the root typecheck gate

Baseline: Implemented. E2E tsconfig shipped.

Dependencies: PLAT-1900 Base tsconfig contract; DISC-1404 Web app tsconfig contract (the map it extends); PLAT-1908 Test and check script group contract.

Notes: This is the third tsconfig in the alias family; all three mirror the same workspace layout.

### PLAT-1918 Root manifest lint-staged map contract

What it does: The `lint-staged` block in root `package.json`: one glob, `*.{ts,tsx,js,jsx,mjs,cjs}`, running eslint --fix then prettier --write. Markdown, JSON, and CSS staged files pass through unformatted by the hook (repo-wide format covers them on demand).

Repo placement: root `package.json`, `lint-staged` key.

Rules:

- Code files only in the hook; prettier's own ignore file (PLAT-1913) still applies inside the run.
- Fix-then-format order: eslint --fix first, prettier second.

Acceptance:

- [x] Single glob covering all code extensions
- [x] eslint then prettier order

Baseline: Implemented. lint-staged map shipped.

Dependencies: PLAT-1916 Husky hooks contract (the runner); PLAT-1912 Prettier config contract.

Notes: Kept deliberately narrow so pre-commit stays fast.

### PLAT-1919 Root manifest engines and metadata contract

What it does: The root manifest's metadata block: name learning-hub, private true, version 0.1.0, MIT license matching LICENSE (DISC-1402), description, and `engines.node >= 24` as the single runtime floor for every workspace and CI job.

Repo placement: root `package.json`, top-level keys.

Rules:

- private true forever; the publishable surface is none.
- The Node floor moves only with a repo-wide audit of CI images and docs.

Acceptance:

- [x] engines.node >= 24
- [x] License field matches LICENSE

Baseline: Implemented. Root metadata shipped.

Dependencies: DISC-1402 License file contract; PLAT-1906 Root package manifest contract.

Notes: CI workflow entries record the Node version each job actually runs.

### PLAT-1920 Root manifest overrides contract

What it does: The root manifest's `overrides` block: npm-level dependency version pins applied across every workspace, the monorepo's single lever for forcing a transitive dependency version without editing each workspace.

Repo placement: root `package.json`, `overrides` key.

Rules:

- Overrides live only at the root; workspaces never declare their own (npm applies root overrides to the whole tree).
- An override is a deliberate, recorded pin; removing one is a dependency decision, not cleanup.

Acceptance:

- [x] Overrides centralized at the root

Baseline: Implemented. Root overrides shipped.

Dependencies: PLAT-1906 Root package manifest contract.

Notes: Thin by design; the entry exists so the pin policy is recorded where a future auditor looks.

---

_Batch 180, file 3 of 3. Entries PLAT-1916 through PLAT-1920. Sources: .husky/pre-commit, .husky/commit-msg, tests/e2e/tsconfig.json, root package.json lint-staged/engines/overrides keys, 2026-11-29._
