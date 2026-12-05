# Platform: core modules O (interference, interleaving, journal, knowledge graph, knowledge space)

**Status:** reachable - `packages/core/src/interleaving/index.ts` exists and the import graph reaches it; `packages/core/tests/elo-xp-journal.test.ts` imports it; not driven in a browser.

Grounded in `packages/core/src/{interference/index.ts,interleaving/index.ts,journal.ts,knowledge-graph/index.ts,knowledge-space/index.ts}` (read this session).

### PLAT-1640 Interference domain contract

- **What it does:** `packages/core/src/interference/` is the interference and confusability domain.
- **Repo placement:** `packages/core/src/interference/`.
- **Rules:**
  - The barrel exports cues, similarity, detect, evidence, plan, audit, and report modules.
- **Acceptance:**
  - [ ] All seven modules export through the barrel.
- **Baseline:** [x] Implemented: `packages/core/src/interference/` shipped.
- **Dependencies:** None.
- **Notes:** Serves the interference studio in PLAT-1465's cohort.

### PLAT-1641 Interleaving engine contract

- **What it does:** `packages/core/src/interleaving/index.ts` (225 lines) is the interleaving practice scheduler and discrimination engine.
- **Repo placement:** `packages/core/src/interleaving/`.
- **Rules:**
  - Implements Rohrer and Taylor 2007's interleaving algorithm and Carvalho and Goldstone 2014's category discrimination theory per the header (recorded descriptively): interleaved practice prevents cue-overfitting and forces continuous category discrimination, with the header recording up to a 43% boost in delayed retention.
- **Acceptance:**
  - [ ] Schedules force category discrimination.
- **Baseline:** [x] Implemented: `packages/core/src/interleaving/` shipped.
- **Dependencies:** zod.
- **Notes:** Engine behind PLAT-1547.

### PLAT-1642 Journal helpers contract

- **What it does:** `packages/core/src/journal.ts` is journal weekly aggregation (pure transforms of view and table rows passed in) plus entry validation.
- **Repo placement:** `packages/core/src/journal.ts`.
- **Rules:**
  - The server queries v_daily_reviews, v_xp_daily, focus_sessions, habit_logs, and journal_entries and hands the rows here; day keys come from `./streaks`.
- **Acceptance:**
  - [ ] Aggregation is row-in, shape-out with no queries.
- **Baseline:** [x] Implemented: `packages/core/src/journal.ts` shipped.
- **Dependencies:** `./streaks`.
- **Notes:** Engine behind DISC-1059.

### PLAT-1643 Knowledge graph engine contract

- **What it does:** `packages/core/src/knowledge-graph/index.ts` (154 lines) is the adaptive knowledge graph and prerequisite dependency engine.
- **Repo placement:** `packages/core/src/knowledge-graph/`.
- **Rules:**
  - Implements a DAG for curriculum concepts and skills: cycle detection and topological sort, prerequisite mastery checks, and remedial learning pause logic (failures in a root prerequisite pause dependent units until stability improves).
- **Acceptance:**
  - [ ] Cycles are detected, never created.
  - [ ] Remedial pauses gate dependents.
- **Baseline:** [x] Implemented: `packages/core/src/knowledge-graph/` shipped.
- **Dependencies:** `./types`.
- **Notes:** Engine behind DISC-1043 and DISC-1044.

### PLAT-1644 Knowledge space domain contract

- **What it does:** `packages/core/src/knowledge-space/` is the knowledge space theory and adaptive prerequisite graph studio domain.
- **Repo placement:** `packages/core/src/knowledge-space/`.
- **Rules:**
  - The header grounds it in Doignon and Falmagne 1985/1999 (knowledge spaces), Falmagne and Doignon 1988/2011 (learning spaces and Markovian testing), and Albert and Lukas 1999 (competence-based KST), recorded descriptively.
- **Acceptance:**
  - [ ] The studio engine exports through the barrel.
- **Baseline:** [x] Implemented: `packages/core/src/knowledge-space/` shipped.
- **Dependencies:** None.
- **Notes:** Serves the knowledge-space studio in DISC-960's cohort.
