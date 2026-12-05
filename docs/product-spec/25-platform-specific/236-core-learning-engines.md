# Platform: core learning engines (streaks, sessions, retrieval coverage, mnemonics, linter)

**Status:** reachable - `packages/core/src/linter.ts` exists and the import graph reaches it; `packages/core/tests/linter.test.ts` imports it; not driven in a browser.

Grounded in `packages/core/src/{streaks.ts,review.ts,retrieval.ts,memory.ts,linter.ts}` (read this session).

### PLAT-1590 Streak logic contract

- **What it does:** `packages/core/src/streaks.ts` (104 lines) is streak logic, forgiving by design.
- **Repo placement:** `packages/core/src/streaks.ts`.
- **Rules:**
  - The header records the design grounding: Duolingo data showing streaks plus freezes multiply retention, and GitHub-style unforgiving streaks creating guilt, which this design avoids (recorded descriptively); state carries current, best, lastActiveDate, freezes, and weekendAmulet; pure functions, with the DB layer applying them.
- **Acceptance:**
  - [ ] Freezes and the weekend amulet forgive gaps.
- **Baseline:** [x] Implemented: `packages/core/src/streaks.ts` shipped.
- **Dependencies:** None.
- **Notes:** Forgiveness is the recorded product stance.

### PLAT-1591 Session building contract

- **What it does:** `packages/core/src/review.ts` (236 lines) is review session logic: session building with hypercorrection priority, the session energy system, worked-example fading for proofs, and Yerkes-Dodson difficulty tuning (framework note recorded descriptively).
- **Repo placement:** `packages/core/src/review.ts`.
- **Rules:**
  - Pure module, safe for client bundles; session modes are normal, pretest, and cram; candidates carry recentRevlog (the card's most recent revlog entry) as hypercorrection input.
- **Acceptance:**
  - [ ] Modes cover normal, pretest, cram.
  - [ ] Candidates carry their latest revlog.
- **Baseline:** [x] Implemented: `packages/core/src/review.ts` shipped.
- **Dependencies:** `./types`.
- **Notes:** The engine behind PLAT-1581's pipeline.

### PLAT-1592 Retrieval coverage ranking contract

- **What it does:** `packages/core/src/retrieval.ts` (78 lines) is the pure half of the "Read but never tested" panel, the fluency-illusion guard.
- **Repo placement:** `packages/core/src/retrieval.ts`.
- **Rules:**
  - Ranks database-prefiltered zero-card material most-recently-opened first, per the header's rationale that what you touched last is what you are most likely to think you know; cites Roediger and Karpicke 2006 and Adesope 2017 as the repo's framework notes, recorded descriptively; no DB imports, so the ranking stays testable without SQLite.
- **Acceptance:**
  - [ ] Ranking is recency-ordered over prefiltered rows.
  - [ ] No DB imports.
- **Baseline:** [x] Implemented: `packages/core/src/retrieval.ts` shipped.
- **Dependencies:** zod.
- **Notes:** Engine behind DISC-1057.

### PLAT-1593 Memory helpers contract

- **What it does:** `packages/core/src/memory.ts` (127 lines) provides the Major system, PAO chunking, and memory-palace walk ordering.
- **Repo placement:** `packages/core/src/memory.ts`.
- **Rules:**
  - The digit-to-consonant map follows the standard mnemonic canon recorded in the header (0 s/z, 1 t/d, 2 n, 3 m, 4 r, 5 L, 6 sh/ch/j, 7 k/g, 8 f/v, 9 p/b); pure module, safe for client bundles.
- **Acceptance:**
  - [ ] The map matches the recorded canon.
- **Baseline:** [x] Implemented: `packages/core/src/memory.ts` shipped.
- **Dependencies:** None.
- **Notes:** Serves the palace surfaces in PLAT-1573's family.

### PLAT-1594 Card linter contract

- **What it does:** `packages/core/src/linter.ts` (379 lines) is the card quality linter: a selected subset of Wozniak's 20 rules as automated checks on CardContent (the repo's framework note, recorded descriptively).
- **Repo placement:** `packages/core/src/linter.ts`.
- **Rules:**
  - Implemented checks recorded in the header: W1 minimum information, W2 avoid sets, W3 minimum answer length (answers over about 8 words), W6 interference (near-duplicates in a deck), W9 source provenance, W10 imagery, W11 cloze deletion for long basics, W14 context cues; pure module, safe for client bundles.
- **Acceptance:**
  - [ ] Each recorded rule fires on its pattern.
- **Baseline:** [x] Implemented: `packages/core/src/linter.ts` shipped.
- **Dependencies:** Card content types.
- **Cross-references:** DISC-732 pins the test file.
- **Notes:** Runs on every content edit (PLAT-1519, DISC-1035).
