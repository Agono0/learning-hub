# 25. Root dotfiles (wrap-up)

The repo-root configuration dotfiles, each small but load-bearing for contributor consistency.

### PLAT-1911 Root gitignore contract

What it does: Root `.gitignore`, organized in labeled sections: dependencies (node_modules, .pnpm-store), local data and secrets (data/, _.db and its journal/wal/shm siblings, .env variants), signing material (_.jks, *.keystore, key.properties, keystore.properties, *.p12, *.pfx, *.pem, *.key - with a carved-out exception `!**/icons/**/*.key`), web/TypeScript build output (.next/, out/, dist/, extension dist, worker .wrangler, tsbuildinfo, next-env.d.ts, .eslintcache, coverage, .vitest, .turbo - and apps/web/AGENTS.md, a generated file), and native build output.

Repo placement: `.gitignore` (root).

Rules:

- Signing material never commits; the icons .key exception is deliberate and narrow.
- Local databases and env files never commit, matching the local-first data model (DISC-1400).
- Generated files (next-env.d.ts, apps/web/AGENTS.md) stay untracked.

Acceptance:

- [x] Secret and signing sections present with the icons exception
- [x] Database and env patterns ignored
- [x] All build-output classes covered

Baseline: Implemented. Root .gitignore shipped.

Dependencies: DISC-1400 Security policy doc contract (the model these ignores enforce); DISC-1405 Web app gitignore contract (the app-local sibling).

Notes: The `!**/icons/**/*.key` exception protects real keystores without breaking icon assets named .key.

### PLAT-1912 Prettier config contract

What it does: Root `.prettierrc`: printWidth 100, no semicolons, single quotes, trailing commas everywhere. Drives `npm run format` / `format:check` (PLAT-1908) and the lint-staged pass (PLAT-1916).

Repo placement: `.prettierrc` (root).

Rules:

- One style config for the whole monorepo; no per-app overrides.
- The four options are the complete style law; everything else is prettier default.

Acceptance:

- [x] Four-option config present
- [x] Consumed by scripts and the pre-commit hook

Baseline: Implemented. Prettier config shipped.

Dependencies: PLAT-1908 Test and check script group contract; PLAT-1916 Husky hooks contract.

Notes: This spec repository's own formatting passes through the same config.

### PLAT-1913 Prettier ignore contract

What it does: Root `.prettierignore`: generated output never formatted (node_modules, dist, out, .next, coverage, package-lock.json, *.tsbuildinfo, next-env.d.ts), local-only directories (data/, .agents/, .zcode/, math-333/, .husky/_/), and - deliberately - the vendored skill library `.claude/` and `docs/handoffs/`, whose content is upstream or archival and must not be reformatted.

Repo placement: `.prettierignore` (root).

Rules:

- Vendored third-party content (.claude/) keeps upstream formatting; attribution lives in the skills README (DISC-1406).
- Handoff docs are archival records; formatting churn is excluded.

Acceptance:

- [x] Generated and local-only paths ignored
- [x] .claude/ and docs/handoffs/ explicitly excluded with reasons

Baseline: Implemented. Prettier ignore shipped.

Dependencies: DISC-1406 Skills collection README contract; DISC-1393 Handoffs directory contract.

Notes: The ignore file is what makes format:check meaningful instead of noisy.

### PLAT-1914 EditorConfig contract

What it does: Root `.editorconfig` (root = true): UTF-8, LF line endings, final newline, trailing whitespace trimmed, 2-space indent for everything - with two exceptions: markdown keeps trailing whitespace (hard line breaks) and Windows batch files (*.bat, *.cmd) use CRLF.

Repo placement: `.editorconfig` (root).

Rules:

- The markdown and batch exceptions are load-bearing; removing them corrupts md hard breaks and batch execution.

Acceptance:

- [x] Universal defaults with exactly the md and bat/cmd exceptions

Baseline: Implemented. EditorConfig shipped.

Dependencies: PLAT-1912 Prettier config contract (the formatter that agrees with these defaults).

Notes: Editor defaults agree with prettier so contributors cannot fight the formatter by accident.

### PLAT-1915 Env example contract

What it does: Root `.env.example`: the documented, fully optional environment surface. LEARNING_HUB_DB (database path, default resolved by walking up to <repo>/data/learning-hub.db), LEARNING_HUB_PORT (headless server port, default 3300, malformed values fall back with a warning), LEARNING_HUB_WEBHOOKS (comma-separated event=url subscriptions with 3s timeout, logged-only failures, never blocking the engine), LEARNING_HUB_HOST (bind host, kept at 127.0.0.1 with the no-auth warning), and NEXT_PUBLIC_LEARNING_HUB_TARGET. Every variable carries its default and behavior in comments; `npm run dev` works with none set.

Repo placement: `.env.example` (root); real `.env` files are git-ignored (PLAT-1911).

Rules:

- Everything optional; the file documents defaults rather than requiring values.
- The no-auth warning on LEARNING_HUB_HOST stays, matching the security policy (DISC-1400).
- Webhook delivery failures never fail the engine (recorded from the file's contract).

Acceptance:

- [x] Every variable commented with default and fallback behavior
- [x] No-auth warning present on the host variable
- [x] Zero-config dev preserved

Baseline: Implemented. .env.example shipped.

Dependencies: DISC-1400 Security policy doc contract; PLAT-1911 Root gitignore contract.

Notes: This file is the env-var reference; behavior details live in the server and path-resolution entries.

---

_Batch 180, file 2 of 3. Entries PLAT-1911 through PLAT-1915. Sources: .gitignore, .prettierrc, .prettierignore, .editorconfig, .env.example heads, 2026-11-29._
