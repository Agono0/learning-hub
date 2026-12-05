# Core contracts: db repositories H (visual, workload, world, XP)

**Status:** reachable - `packages/db/src/repos/visual.ts` exists and the import graph reaches it; `packages/db/tests/world-ledger-integrity.test.ts` imports it; not driven in a browser.

Grounded in `packages/db/src/repos/{visual,workload,world,xp}.ts` (read this session).

### DISC-829 Visual learning repository contract

- **What it does:** repos/visual.ts (259 lines) persists mind-maps, batch occlusion card generation, and handwritten review attempt images.
- **Repo placement:** `packages/db/src/repos/visual.ts` over mindmaps, cards, decks, and cardAttemptImages with core mindmapToCards and expandOcclusionToCards.
- **Rules:**
  - Mind-maps store nodesJson and edgesJson as authored JSON; updates patch only supplied fields and always refresh updatedAt; listing orders by updatedAt newest first.
  - Card generation (mindmapToCards, expandOcclusionToCards) is pure in core; the repo persists the produced cards inside withTransaction.
  - Attempt images persist per card attempt for handwritten review.
  - Deletes tombstone through pendingTombstone (DISC-461).
- **Acceptance:**
  - [ ] A mind-map patch leaves unsupplied fields untouched.
  - [ ] A generated card batch commits or rolls back as one transaction.
- **Baseline:** [x] Implemented: `packages/db/src/repos/visual.ts` shipped.
- **Dependencies:** DISC-461, DISC-796, DISC-449.
- **Notes:** Pairs with the canvas repo (DISC-796) on the occlusion side and the threshold studio (PLAT-1228) on the web side.

### DISC-830 Workload repository contract

- **What it does:** repos/workload.ts (77 lines) is the unsuspended-card workload projection and the transactional due-date shifts the forecast, balance, and catch-up tools on every host share (MCP workload_balance, CLI workload).
- **Repo placement:** `packages/db/src/repos/workload.ts` over cards with core WorkloadCardItem.
- **Rules:**
  - workloadCards maps unsuspended cards to WorkloadCardItem with intervalDays from scheduledDays and zeros where FSRS state is unset; no implicit cap, an explicit limit samples.
  - Due shifts write pre-computed core outputs (balanceWorkload, catchUpBacklog) in ONE withTransaction, the direct replacement for the old per-host row-by-row loops.
  - One shift is one absolute due-date write: card id plus new ISO due; the repo never computes the shift, only applies core's.
  - The header notes the MCP tool and CLI previously carried verbatim duplicates of the select and both shift transactions, recorded descriptively; this module is the single address.
- **Acceptance:**
  - [ ] A balance pass applies all shifts atomically or none.
  - [ ] Shifted due dates equal the core outputs exactly.
- **Baseline:** [x] Implemented: `packages/db/src/repos/workload.ts` shipped.
- **Dependencies:** PLAT-1230, DISC-449, DISC-721.
- **Cross-references:** PLAT-1704 is a duplicate entry for the same subject (this entry is canonical, recorded in the duplicate-reconciliation pass).
- **Notes:** The header also cites the repo's Hard Rule #6 on transactions, recorded descriptively; the atomicity requirement stands on its own here.

### DISC-831 World and study coin repository contract

- **What it does:** repos/world.ts (417 lines) persists the 3D low-poly world and avatars, forest plots planted by focus sessions, the cryptographic study coin ledger, the marketplace, and world settings.
- **Repo placement:** `packages/db/src/repos/world.ts` over userAvatars, forestPlots, studyCoinLedger, marketItems, and userWorldSettings with core computeLedgerSignature, DEFAULT_MARKET_CATALOG, and GENESIS_LEDGER_HASH.
- **Rules:**
  - getUserAvatar lazily creates the default avatar (char_apprentice, default skin, oak and pine trees unlocked) on first read.
  - The study coin ledger is hash-chained: every entry's signature computes through core computeLedgerSignature from GENESIS_LEDGER_HASH, so a tampered row breaks the chain verifiably.
  - Marketplace purchases and catalog entries follow core DEFAULT_MARKET_CATALOG; multi-row writes run in withTransaction.
  - Reads bound through rowLimit.
- **Acceptance:**
  - [ ] A modified historical ledger row fails signature verification.
  - [ ] First avatar read creates the documented default.
- **Baseline:** [x] Implemented: `packages/db/src/repos/world.ts` shipped.
- **Dependencies:** DISC-449, PLAT-1303, PLAT-1031.
- **Notes:** The header marks this the repo's Milestone 16 module, recorded descriptively. Forest plots join the timeline (DISC-828) as the tree kind.

### DISC-832 XP repository contract

- **What it does:** repos/xp.ts (79 lines) is the single append-only write path for experience points: every non-grade producer routes through awardXp.
- **Repo placement:** `packages/db/src/repos/xp.ts` over xpEvents with core XP_REWARDS and XPSource.
- **Rules:**
  - xp_events is insert-only: the module exports no update or delete API, which is the enforcement mechanism, not a convention.
  - Card grades keep flowing through review-service (their composite amount is computed there); every other producer routes through awardXp.
  - Amounts come from core's XP_REWARDS map: XP_SOURCES names the canonical default per source (review, lesson, teachback, focus, quest, habit, journal, idea, achievement, debate, league); this module never re-derives a number, and rebalancing happens in core plus its golden tests.
  - Dynamic sources (boss bounties, per-row quest rewards) are deliberately absent from XP_SOURCES and must pass amount explicitly, with a justifying comment at the call site; awardXp throws when a source has no canonical amount and none was passed.
  - A multi-row write must call awardXp with its transaction handle so the XP row lands in the same commit.
- **Acceptance:**
  - [ ] awardXp without an amount throws for a dynamic source.
  - [ ] An XP row inside a caller transaction rolls back with it.
- **Baseline:** [x] Implemented: `packages/db/src/repos/xp.ts` shipped.
- **Dependencies:** PLAT-1282, DISC-449, DISC-814.
- **Cross-references:** DISC-1187 is a duplicate entry for the same subject (this entry is canonical, recorded in the duplicate-reconciliation pass).
- **Notes:** The header cites the repo's AGENTS.md rules 6, 7, and 8 as its own authority claims, recorded here strictly as descriptive facts about the repo's conventions. The single-path design stands on the export surface alone.
