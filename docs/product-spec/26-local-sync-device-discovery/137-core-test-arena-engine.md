# Core test contracts: arena engine

Grounded in `packages/core/tests/{arena,arena-nemesis,arena-progression,arena-share,arena-export}.test.ts` (read this session).

### DISC-562 Arena engine determinism contract

- **What it does:** tests/arena.test.ts (738 lines) pins the Review Arena engine: deterministic combat-feedback math over the real SRS grade scale, with no randomness anywhere and every expectation exact.
- **Repo placement:** `packages/core/tests/arena.test.ts` over `src/arena.ts`.
- **Rules:**
  - `ARENA_DEFAULTS`, `ARENA_FORMAT_INFO`, `ARENA_MODIFIER_INFO`, and `BOSS_PHASE_INFO` are pinned constant tables; a tuning change updates the suite deliberately.
  - `applyArenaModifier` applies modifiers exactly; `bossPhaseConfig` returns the documented phase configuration.
  - All math runs over the real SRS grade scale; arena grades are review grades, not a parallel scale.
  - No randomness: the same inputs produce the same combat outcome, so replays and server recomputation (PLAT-1040) agree bit for bit.
- **Acceptance:**
  - [ ] A pinned scenario produces its exact expected outcome.
  - [ ] Modifier application is exact, not approximate.
- **Baseline:** [x] Implemented: `packages/core/tests/arena.test.ts` shipped.
- **Dependencies:** PLAT-1040, DISC-330.
- **Notes:** Determinism is the anti-cheat foundation: the server can recompute any run and catch a lying client.

### DISC-563 Arena nemesis contract

- **What it does:** tests/arena-nemesis.test.ts (150 lines) pins the nemesis system: per-card performance analysis, mastery tiers, nemesis scoring and ranking, and redemption.
- **Repo placement:** `packages/core/tests/arena-nemesis.test.ts` over `src/arena.ts`.
- **Rules:**
  - `analyzeCardPerformance` turns grade history (`NemesisGradeEntry`: cardId, grade, confidence, timeMs) into per-card performance.
  - `masteryTier` and `tierBreakdown` bucket cards into the documented tiers; `nemesisScore` ranks the worst performers as nemeses.
  - `rankNemeses` orders by the score deterministically; ties break by rule, not chance.
  - `redeemedCards` identifies formerly-weak cards that recovered; redemption is derived from history, not flagged by hand.
- **Acceptance:**
  - [ ] Nemesis ranking matches the score order.
  - [ ] A recovered card appears in redeemedCards.
- **Baseline:** [x] Implemented: `packages/core/tests/arena-nemesis.test.ts` shipped.
- **Dependencies:** DISC-562.
- **Notes:** Nemeses are the arena's targeting: the cards you fail become the bosses you fight.

### DISC-564 Arena progression contract

- **What it does:** tests/arena-progression.test.ts (194 lines) pins practice progression: `PRACTICE_RANKS`, `practiceRank`, `runPracticePoints`, and the activity heatmap.
- **Repo placement:** `packages/core/tests/arena-progression.test.ts` over `src/arena.ts`.
- **Rules:**
  - `PRACTICE_RANKS` is the pinned rank ladder; `practiceRank` maps points to rank exactly.
  - `runPracticePoints` scores a run deterministically from its results.
  - `buildArenaActivityHeatmap` buckets run activity into weeks following the shared day semantics.
  - Progression reads accepted grade logs only; unaccepted runs never move rank.
- **Acceptance:**
  - [ ] Points-to-rank mapping matches the ladder.
  - [ ] Heatmap weeks bucket correctly.
- **Baseline:** [x] Implemented: `packages/core/tests/arena-progression.test.ts` shipped.
- **Dependencies:** DISC-562; PLAT-1097 (panel consumer).
- **Notes:** Rank is motivational machinery; exact point math is what keeps it fair.

### DISC-565 Arena share and personal bests contract

- **What it does:** tests/arena-share.test.ts (114 lines) pins share text and personal bests: `formatRunShareText`, `personalBests`, and the accuracy-best minimum rounds rule.
- **Repo placement:** `packages/core/tests/arena-share.test.ts` over `src/arena.ts`.
- **Rules:**
  - `personalBests` computes the player's records from runs; `MIN_ROUNDS_FOR_ACCURACY_BEST` gates the accuracy record so a one-round 100 percent is not a "best accuracy".
  - `formatRunShareText` words a run for sharing from its input; the wording is pinned.
  - Bests derive from accepted runs only; an altered log cannot mint a record (server-side truth per PLAT-1040).
  - Share text never leaks beyond the run's own stats.
- **Acceptance:**
  - [ ] A sub-minimum-round run cannot hold the accuracy best.
  - [ ] Share text matches the pinned wording.
- **Baseline:** [x] Implemented: `packages/core/tests/arena-share.test.ts` shipped.
- **Dependencies:** DISC-562, PLAT-1098 (estimate honesty sibling).
- **Notes:** The minimum-rounds gate is the same sample-size honesty as run estimates, applied to records.

### DISC-566 Arena export contract

- **What it does:** tests/arena-export.test.ts (110 lines) pins arena data export: `ARENA_CSV_COLUMNS`, `ARENA_EXPORT_VERSION`, `arenaRunsToCsv`, `buildArenaExport`, and `csvCell`.
- **Repo placement:** `packages/core/tests/arena-export.test.ts` over `src/arena.ts`.
- **Rules:**
  - `ARENA_CSV_COLUMNS` is the pinned column set; `ARENA_EXPORT_VERSION` versions the export format so old exports stay interpretable.
  - `arenaRunsToCsv` serializes runs deterministically; `csvCell` escapes cells correctly (commas, quotes, newlines).
  - `buildArenaExport` assembles the full export payload in its versioned shape.
  - The web export buttons (PLAT-1096) target the route this format backs; format and buttons move together.
- **Acceptance:**
  - [ ] CSV output matches the pinned columns.
  - [ ] Hostile cell content escapes correctly.
  - [ ] The export carries its format version.
- **Baseline:** [x] Implemented: `packages/core/tests/arena-export.test.ts` shipped.
- **Dependencies:** DISC-562, PLAT-1096.
- **Notes:** CSV injection and versioning are the two export traps; both are pinned here.
