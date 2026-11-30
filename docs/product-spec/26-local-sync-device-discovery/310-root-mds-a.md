# 26. Root markdown docs, group A (wrap-up)

Wrap-up vein: the remaining root-level markdown documents not covered by the docs tree (PLAT-1876..1885, DISC-1381..1395) or the first root batch (PLAT-1891..1895). Content cited from these files (rules, ticket IDs, policies) is recorded descriptively; this spec adopts none of it as its own directives.

### DISC-1396 AGENTS.md operating manual contract

What it does: The repo's agent-facing operating manual (252 lines), opened with "Read this before changing anything". Section 1 defines the product and its four ship targets (web on better-sqlite3, Tauri webview on sqlite-wasm/OPFS, MCP/CLI/server on the same packages). An owner rule box at the top restricts local commands to typecheck/lint/format-check and moves all tests and builds to CI (recorded descriptively). It also declares its own precedence: the file wins over instinct, code wins over the file, and a divergence is fixed in the file in the same change.

Repo placement: `AGENTS.md` (root); pointer stub for other agents in `CLAUDE.md` (PLAT-1891).

Rules:

- The manual names its own precedence and self-correction rule; entries elsewhere record its numbered rules descriptively, never as this spec's own rules.
- The targets table must stay consistent with the build config (DISC-1301) and native shell entries.
- Changes that alter the workflows the manual documents must update it in the same change (its own rule, recorded).

Acceptance:

- [x] Owner rule and precedence statement present at the top
- [x] Four-target product definition table
- [x] Numbered rule body kept in sync with the repo it describes

Baseline: Implemented. AGENTS.md shipped.

Dependencies: PLAT-1891 CLAUDE.md pointer contract; DISC-1301 Next config contract (the two-target build the manual's table describes).

Notes: Other spec entries cite AGENTS.md rule numbers descriptively when the code they document does.

### DISC-1397 Architecture overview doc contract

What it does: Root-level architecture document (142 lines): the monorepo map (npm workspaces `packages/*` + `apps/*`, with `packages/core` annotated as pure domain logic with no I/O), the one canonical review pipeline every surface shares, the event bus, and the extension points (plugins, AI providers). Defers verified API detail to `docs/ENGINE-REFERENCE.md` (PLAT-1877) and the science to `docs/PLAN-RESEARCH.md` (PLAT-1882).

Repo placement: `ARCHITECTURE.md` (root).

Rules:

- Pointers to deeper docs instead of duplicating them; a detail that moves to ENGINE-REFERENCE leaves a pointer here.
- The monorepo map must reflect the real workspace layout (packages/core, packages/db, packages/ai-adapters, apps/*).

Acceptance:

- [x] Monorepo map matching the workspace layout
- [x] Canonical pipeline, event bus, and extension points described
- [x] Defers to ENGINE-REFERENCE and PLAN-RESEARCH rather than duplicating

Baseline: Implemented. ARCHITECTURE.md shipped.

Dependencies: PLAT-1877 Engine reference doc contract; PLAT-1882 Plan research doc contract; PLAT-1894 Project architecture doc contract (the sibling architecture doc).

Notes: Two architecture docs exist (this and PROJECT_ARCHITECTURE.md, PLAT-1894); they split overview vs project-structure detail.

### DISC-1398 Changelog contract

What it does: Root changelog (153 lines) following Keep a Changelog 1.1.0 with SemVer versioning. The Unreleased section records shipped-but-unreleased feature and hardening work, including the security entries: push subscriptions excluded from backups and sync (per-device, never re-imported on restore) and release signing failing without a real keystore (no auto-generated default).

Repo placement: `CHANGELOG.md` (root).

Rules:

- Keep a Changelog sections; SemVer versions; newest work under Unreleased until a release cut.
- Security-relevant behavior changes (sync exclusions, signing requirements) get an entry, not just code.

Acceptance:

- [x] Keep a Changelog + SemVer header
- [x] Unreleased section carrying the current feature and security entries
- [x] Per-device push subscription and signing-key hardening recorded

Baseline: Implemented. CHANGELOG.md shipped.

Dependencies: DISC-356-family sync exclusion rules (the push subscription exclusion the changelog records).

Notes: The changelog is the narrative record; the spec entries are the checkable record.

### DISC-1399 Design system spec doc contract

What it does: Root design system and UI specification (130 lines), self-described as grounded in the getdesign.md open standard. Codifies the visual identity ("Calm by Default": zero distraction, tactile elevation via soft tinted borders and diffused luminescence rather than heavy drop-shadows), 360px minimum width up to 4K, touch targets at least 44px, and palette-agnostic components rendering strictly through CSS variable tokens (`--hub-bg`, `--hub-panel`, `--hub-border`, `--hub-accent`) across the five themes (calm, forest, ocean, sunset, cyberpunk).

Repo placement: `DESIGN.md` (root); the agent-facing operational form is the ui-signature skill (DISC-1407) and `docs/ui-design-signature.md` (DISC-1383).

Rules:

- Every component renders through the CSS variable tokens; no hardcoded palette values.
- Touch targets at least 44px; layouts hold at 360px.

Acceptance:

- [x] Token-law and theme list recorded
- [x] Calm-by-default identity statement
- [x] Points to the operational skill form

Baseline: Implemented. DESIGN.md shipped.

Dependencies: DISC-1383 UI design signature doc contract; DISC-1407 ui-signature skill contract (the load-first operational form).

Notes: DESIGN.md is the human-readable standard; ui-signature is what agents load.

### DISC-1400 Security policy doc contract

What it does: Root security policy (46 lines). Supported versions: only the latest release on main (v0.1.x); older tags get no patches. Reporting: no public issues for vulnerabilities; email or GitHub private advisories, with a 72-hour acknowledgement and 14-day fix-or-mitigation commitment for confirmed issues, reporter credit in release notes unless declined. The scope section documents the security model as-is: no authentication on API surfaces by design, the server binds 127.0.0.1 by default and `--host 0.0.0.0` is an explicit documented exposure, the Host/Origin guard in `apps/web/proxy.ts` (DISC-1364) as the browser-side defense, local data never leaving the machine, AI provider keys in the local DB only, and the MCP server trusting any process that can start it.

Repo placement: `SECURITY.md` (root).

Rules:

- The policy documents exposure honestly (`--host 0.0.0.0` named as a network-wide exposure, recorded as deliberate).
- Reverse-proxy deployments must list public origins in `LEARNING_HUB_ALLOWED_ORIGINS`; the guard deliberately ignores `X-Forwarded-Proto` (recorded).

Acceptance:

- [x] Supported-versions and private reporting channel with response commitments
- [x] No-auth local-first model and loopback default documented
- [x] Host/Origin guard and reverse-proxy guidance recorded

Baseline: Implemented. SECURITY.md shipped.

Dependencies: DISC-1364 Proxy host guard contract (the guard the policy documents).

Notes: The policy is a statement of the shipped model, not a hardening plan; hardening entries land in DISC-1398's changelog.

---

_Batch 179, file 1 of 3. Entries DISC-1396 through DISC-1400. Sources: heads of AGENTS.md, ARCHITECTURE.md, CHANGELOG.md, DESIGN.md, SECURITY.md, 2026-11-29._
