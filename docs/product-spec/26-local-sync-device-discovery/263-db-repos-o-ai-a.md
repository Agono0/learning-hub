# Device & Sync Spec Entries - DB Repos O and AI Adapters

**Status:** reachable - `packages/ai-adapters/src/index.ts` exists and the import graph reaches it; `packages/core/tests/ai-registry.test.ts` imports it; not driven in a browser.

Device-sync lane entries for local-sync and device-discovery concerns. Batch 151, file 1 of 3: the last two packages/db repositories (world, xp), then the packages/ai-adapters vein opens. Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### DISC-1186 World repository contract

What it does: World repository covering five Milestone-16 families (the milestone label is the file's own note, recorded descriptively): the 3D low-poly world and avatars, forest plots (planted trees from focus sessions), the cryptographic study coin ledger, marketplace purchases and catalog, and world plus timer settings.

Repo placement: `packages/db/src/repos/world.ts` (417 lines).

Rules:

- Five persisted families: world/avatars, forest plots, study coin ledger, marketplace, world/timer settings.
- Forest plots derive from focus sessions.
- The study coin ledger is cryptographic.

Acceptance:

- [x] All five Milestone-16 families persist
- [x] Forest plots tied to focus sessions
- [x] Cryptographic study coin ledger

Baseline: Implemented. World repository shipped in packages/db.

Dependencies: world core PLAT-1667; study-coin ledger DISC-886 (timeline source).

Notes: Marketplace purchases flow through the coin ledger, so every purchase has a ledger entry.

### DISC-1187 XP repository contract

What it does: XP economy - the ONE append-only write path for experience points. The header records the house rules descriptively (rule 7: "never update XP by hand"; rule 8: `xp_events` is insert-only, which this repo preserves by exporting no update/delete API). Card grades keep flowing through review-service (their composite amount is computed there); every other producer routes through `awardXp`. Amounts come from core's `XP_REWARDS` map - this module never re-derives an amount.

Repo placement: `packages/db/src/repos/xp.ts` (79 lines).

Rules:

- `xp_events` is insert-only; this repo exports no update or delete API.
- Card-grade XP flows through review-service; all other producers use `awardXp`.
- Amounts come from core `XP_REWARDS`; the repo never re-derives amounts.
- House rule citations recorded descriptively.

Acceptance:

- [x] Single append-only write path for XP
- [x] No update/delete API exported
- [x] Non-grade producers route through `awardXp` with `XP_REWARDS` amounts

Baseline: Implemented. XP repository shipped in packages/db.

Dependencies: XP core PLAT-1582; review-service for card-grade XP.

Cross-references: Duplicate of DISC-832 (canonical) for the same subject.

Notes: "No update/delete API" is the enforcement mechanism: the append-only property is structural, not conventional.

### DISC-1188 AI adapters entry contract

What it does: `@learning-hub/ai-adapters` entry point. IMPORTING THIS PACKAGE IS THE REGISTRATION STEP: the module's side effects register the five built-in providers into core's registry. Server apps that can talk to AI import it exactly once (apps/web does it in `src/lib/ai.ts`). Core itself never imports this package - with no adapters imported, only the 'none' provider exists and every surface shows its manual mode.

Repo placement: `packages/ai-adapters/src/index.ts` (31 lines).

Rules:

- Import equals registration: side effects register the five built-in providers.
- Imported exactly once per server app (apps/web uses `src/lib/ai.ts`).
- Core never imports the adapters package.
- Without the import, only the 'none' provider exists and surfaces show manual mode.

Acceptance:

- [x] Side-effect registration of the five built-in providers
- [x] Exactly-once import per server app
- [x] No dependency from core to ai-adapters
- [x] Manual mode when unimported

Baseline: Implemented. AI adapters entry shipped.

Dependencies: core AI registry (ai.ts in packages/core); apps/web `src/lib/ai.ts` import site.

Notes: The import-as-registration design keeps core dependency-clean while making provider availability explicit at the app entry.

### DISC-1189 AI provider factories contract

What it does: The four built-in SDK provider factories. The header records the history descriptively: logic moved verbatim from the old getAIModel switch in packages/core/src/ai.ts; core itself no longer knows any of this exists (it only sees the registry). Factories build on the AI SDK packages (anthropic, google, openai, openai-compatible) and register with core via `registerAIProvider` with `defaultModelFor` defaults.

Repo placement: `packages/ai-adapters/src/providers.ts` (83 lines).

Rules:

- Four SDK provider factories: Anthropic, Google Generative AI, OpenAI, OpenAI-compatible.
- Registration through core `registerAIProvider`; default models via core `defaultModelFor`.
- Core knows nothing about the factories (registry only).
- Verbatim-move history recorded descriptively.

Acceptance:

- [x] Four SDK factories registered into the core registry
- [x] Default models via core `defaultModelFor`
- [x] No core knowledge of provider specifics

Baseline: Implemented. Provider factories shipped in packages/ai-adapters.

Dependencies: core AI registry; the four AI SDK packages.

Cross-references: PLAT-1262 is a duplicate entry for the same subject (this entry is canonical, recorded in the duplicate-reconciliation pass).

Notes: The fifth provider is the custom endpoint DISC-1191; the four here are the SDK-backed ones.

### DISC-1190 AI SDK client wrapper contract

What it does: Shared AI SDK to AIClient wrapper - the only place in the monorepo besides the provider factories that touches the `ai` package. Wraps generateObject/generateText/streamText into the pinned AIClient port from core, including the one-retry JSON reminder behaviour of the original core ai.ts.

Repo placement: `packages/ai-adapters/src/sdk-client.ts` (75 lines).

Rules:

- Sole `ai`-package touch point besides the provider factories.
- Wraps generateObject, generateText and streamText into core's pinned AIClient port.
- Preserves the one-retry JSON reminder behaviour from the original core implementation.

Acceptance:

- [x] AIClient port implemented over generateObject/generateText/streamText
- [x] One-retry JSON reminder behaviour preserved
- [x] No other monorepo module touches the `ai` package (factories excepted)

Baseline: Implemented. SDK client wrapper shipped in packages/ai-adapters.

Dependencies: core AIClient port (pinned contract); the `ai` package.

Cross-references: PLAT-1264 is a duplicate entry for the same subject (this entry is canonical, recorded in the duplicate-reconciliation pass).

Notes: Pinning the port in core while the SDK lives here is what lets SDK versions bump without touching domain code.

---

_Batch 151, file 1 of 3. Entries DISC-1186 through DISC-1190. Sources: packages/db/src/repos heads (world.ts, xp.ts), packages/ai-adapters/src heads (index.ts, providers.ts, sdk-client.ts), 2026-11-29._
