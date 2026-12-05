# Core contracts: db repositories A (arena, audio, canvas, cards, circadian)

**Status:** reachable - `packages/db/src/repos/arena.ts` exists and the import graph reaches it; `packages/db/tests/arena-settlement.test.ts` imports it; not driven in a browser.

Grounded in `packages/db/src/repos/{arena,audio,canvas,cards,circadian}.ts` (read this session).

### DISC-794 Arena run repository contract

- **What it does:** repos/arena.ts (559 lines) is the Review Arena's persistent record: one row per settled session, keyed by the settlement idempotency key.
- **Repo placement:** `packages/db/src/repos/arena.ts`.
- **Rules:**
  - Rows key on referenceId, shared with the coin ledger: a replayed settlement is a no-op here exactly as it is a no-op for coin minting, so history and economy can never disagree about whether a run happened.
  - Stats are aggregates over those rows for the setup screen's "your record" view.
- **Acceptance:**
  - [ ] A replayed settlement id writes no second row.
- **Baseline:** [x] Implemented: `packages/db/src/repos/arena.ts` shipped.
- **Dependencies:** PLAT-1040, DISC-789.
- **Cross-references:** Duplicate of PLAT-1668 (canonical) for the same subject.
- **Notes:** Sharing the idempotency key with the ledger is the design: two systems, one fact.

### DISC-795 Audio repository contract

- **What it does:** repos/audio.ts (134 lines) provides audio and voice queries: due-card audio scripts and hands-free commute session logs.
- **Repo placement:** `packages/db/src/repos/audio.ts` over the audioSessions, cards, and decks tables with core cardFrontText/cardAnswerText.
- **Rules:**
  - Card text extraction uses the core helpers, so audio reads exactly what review shows.
  - Queries bound through rowLimit (PLAT-1267).
- **Acceptance:**
  - [ ] Due-card scripts pull their pinned card set.
- **Baseline:** [x] Implemented: `packages/db/src/repos/audio.ts` shipped.
- **Dependencies:** DISC-740, PLAT-1267.
- **Cross-references:** Duplicate of PLAT-1669 (canonical) for the same subject.
- **Notes:** Hands-free sessions live or die on text fidelity; the shared helpers guarantee it.

### DISC-796 Canvas and chat sessions repository contract

- **What it does:** repos/canvas.ts (281 lines) covers spatial infinite-canvas boards (items plus edges) and AI multi-turn dialogue transcripts (tutor, feynman, council, brainwrite) with hint tracking.
- **Repo placement:** `packages/db/src/repos/canvas.ts` over the canvases and chatSessions tables with sync tombstones.
- **Rules:**
  - Boards and transcripts persist through the same repository.
  - Deletes go through pendingTombstone for sync (DISC-461).
- **Acceptance:**
  - [ ] Deleted canvas items tombstone for sync.
- **Baseline:** [x] Implemented: `packages/db/src/repos/canvas.ts` shipped.
- **Dependencies:** DISC-461, PLAT-1267.
- **Notes:** Hint tracking on transcripts is what lets the tutor know how much help it already gave.

### DISC-797 Cards repository contract

- **What it does:** repos/cards.ts (183 lines) is the cards and decks repository: deck creation, AI-free basic card generation, and the read-only card and review-event projections the cognitive tools share.
- **Repo placement:** `packages/db/src/repos/cards.ts` (the header records the consolidation: the MCP server previously carried verbatim copies of the deck upsert, the basic-card parser, the cognitive selects, and the confusion-pair revlog query).
- **Rules:**
  - Basic card parsing accepts Q:/A: pairs, front :: back, and front | back forms with no AI involved.
  - Read-only projections serve the weakness radar, sleep TMR planner, and pretest protocol from one definition.
- **Acceptance:**
  - [ ] All three pinned text formats parse into cards.
- **Baseline:** [x] Implemented: `packages/db/src/repos/cards.ts` shipped.
- **Dependencies:** DISC-746, DISC-721.
- **Cross-references:** Duplicate of PLAT-1671 (canonical) for the same subject.
- **Notes:** Another drift-repair consolidation: one definition, every host.

### DISC-798 Circadian repository contract

- **What it does:** repos/circadian.ts (171 lines) is the circadian and passive-learning repository.
- **Repo placement:** `packages/db/src/repos/circadian.ts` over core's generateTmrEarcon, BinauralMode, and HandsFreeGradeEvent.
- **Rules:**
  - Passive-learning events and TMR earcon data persist through this repo.
  - Queries bound through rowLimit and filter by the pinned day/window shapes.
- **Acceptance:**
  - [ ] Hands-free grade events persist and read back.
- **Baseline:** [x] Implemented: `packages/db/src/repos/circadian.ts` shipped.
- **Dependencies:** DISC-721, DISC-722.
- **Cross-references:** Duplicate of PLAT-1672 (canonical) for the same subject.
- **Notes:** Passive learning still writes real rows; the audit trail for sleep and commute sessions lives here.
