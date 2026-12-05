# Platform contracts: database services (cloud sync, mastery, review, seed, channel sync)

**Status:** reachable - `packages/db/src/cloud-sync.ts` exists and the import graph reaches it; `packages/db/tests/cloud-sync-no-credentials.test.ts` imports it; not driven in a browser.

Grounded in `packages/db/src/{cloud-sync.ts,mastery-service.ts,review-service.ts,seed.ts,starter-catalog.ts,share-channel-sync.ts}` (read this session).

### PLAT-1281 Cloud sync engine contract

- **What it does:** packages/db/src/cloud-sync.ts (727 lines) is the runtime-neutral serverless cloud sync engine over an injectable fetch.
- **Repo placement:** `packages/db/src/cloud-sync.ts` (networkFetch in Web/Tauri worker, globalThis.fetch in Node CLI/MCP).
- **Rules:**
  - Supported free providers: Dropbox, GitHub (Secret Gist or Private Repo via PAT), Google Drive (appDataFolder or root), and WebDAV (Nextcloud, Koofr, Fastmail, Box, Synology, self-hosted GET/PUT).
  - Outbound payloads come from backupAll, which strips sync_configs (the file's own security note): credentials never leave inside a backup.
  - The fetch seam matches the AI adapters' pattern (PLAT-1263).
- **Acceptance:**
  - [ ] A backup payload contains no sync_configs rows.
- **Baseline:** [x] Implemented: `packages/db/src/cloud-sync.ts` shipped.
- **Dependencies:** PLAT-1265, LSYN-003.
- **Cross-references:** Duplicate of DISC-452 (canonical) for the same module; DISC-1082 covers the same module.
- **Notes:** Serverless means the user's own cloud account is the server; nothing paid, nothing central.

### PLAT-1282 Mastery service contract

- **What it does:** packages/db/src/mastery-service.ts (113 lines) is the single canonical path for BKT/Elo skill-mastery updates: applySkillResponse.
- **Repo placement:** `packages/db/src/mastery-service.ts` (the header cites the repo's own AGENTS.md rules 6, 7, 8 as the invariants' source, recorded here as descriptive fact).
- **Rules:**
  - Every graded skill response routes through applySkillResponse; no other module may write mastery or elo_events.
  - It runs inside the caller's transaction and never opens its own; async work precedes withTransaction (PLAT-1268).
  - elo_events is append-only: one row per response, never updated.
  - FSRS card state is never touched here: an exam answer is not a card review.
- **Acceptance:**
  - [ ] All mastery writes trace to applySkillResponse.
- **Baseline:** [x] Implemented: `packages/db/src/mastery-service.ts` shipped.
- **Dependencies:** DISC-688, PLAT-1268.
- **Cross-references:** PLAT-1334 and DISC-1091 are duplicate entries for the same module (this entry is canonical, recorded in the duplicate-reconciliation pass). DISC-497 pins the test file.
- **Notes:** One grading path is what makes mastery auditable; the invariant list lives in the file for reviewers.

### PLAT-1283 Review service contract

- **What it does:** packages/db/src/review-service.ts (432 lines) is the canonical spaced-repetition review engine shared across Web UI, Matching Games, MCP, and CLI.
- **Repo placement:** `packages/db/src/review-service.ts` (the header names the repo's own Feature 10/Addon 10 and DEF-001/DEF-005 tracking ids).
- **Rules:**
  - FSRS-6 state transitions via ts-fsrs and core.
  - Predicted retrievability calculation, safe streak tracking preserving current and best records, unified XP rewards, and Elo/BKT skill-tree progression.
  - 100% atomic synchronous transactions with rollback on failure (PLAT-1268).
- **Acceptance:**
  - [ ] A failed review rolls back completely.
- **Baseline:** [x] Implemented: `packages/db/src/review-service.ts` shipped.
- **Dependencies:** DISC-330, PLAT-1282.
- **Cross-references:** DISC-1092 is a duplicate entry for the same subject (this entry is canonical, recorded in the duplicate-reconciliation pass).
- **Notes:** Every host grades through this one service; DISC-753 pins its HTTP face.

### PLAT-1284 Seed and starter catalog contract

- **What it does:** packages/db/src/seed.ts (824 lines) and starter-catalog.ts (1397 lines) pin idempotent seeding and the in-app starter course library.
- **Repo placement:** `packages/db/src/{seed,starter-catalog}.ts` over core ACHIEVEMENTS and curriculum validateLhcf.
- **Rules:**
  - Seeding is idempotent: missing curated rows are added, existing rows never touched, so user favorites and added quotes survive re-seeding.
  - Quote policy: famous, widely-documented quotes only; loose attributions say "commonly attributed" in the context field and are never presented as documented.
  - The starter catalog works identically in Node and the Tauri web worker (sqlite-wasm on OPFS): 100+ learning-science quotes, Major and PAO mnemonic tables, distraction defaults, achievements, and 3 complete LHCF starter courses with zero CLI required.
- **Acceptance:**
  - [ ] Re-seeding preserves user-modified rows.
- **Baseline:** [x] Implemented: `packages/db/src/{seed,starter-catalog}.ts` shipped.
- **Dependencies:** PLAT-1279, DISC-467.
- **Notes:** The attribution policy is a trust feature: a learning app that misattributes quotes teaches badly by example.

### PLAT-1285 Share-channel sync helper contract

- **What it does:** packages/db/src/share-channel-sync.ts (154 lines) is the host-side channel sync helper shared by the headless server routes, MCP tools, and CLI.
- **Repo placement:** `packages/db/src/share-channel-sync.ts` over core's HttpChannelTransport and InMemoryChannelTransport.
- **Rules:**
  - One sync over HTTP: fetch the manifest from the channel's recorded host, refresh the dashboard view fields, then run the learner-state-preserving merge through the core SyncCoordinator.
  - Fetch is injected so runtimes without a global fetch supply their own.
  - All three hosts behave identically because they call this one helper.
- **Acceptance:**
  - [ ] The merge preserves learner state across a sync.
- **Baseline:** [x] Implemented: `packages/db/src/share-channel-sync.ts` shipped.
- **Dependencies:** DISC-769, DISC-738.
- **Cross-references:** DISC-1093 is a duplicate entry for the same subject under a spelling variant (this entry is canonical, recorded in the duplicate-reconciliation pass).
- **Notes:** Host parity by construction: there is one sync implementation, not three that must agree.
