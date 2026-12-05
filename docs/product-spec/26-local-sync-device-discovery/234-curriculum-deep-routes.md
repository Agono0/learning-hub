# Device sync: curriculum deep routes (simulator, glossary, graph, import)

Grounded in `apps/web/src/server/handlers/curriculum/{exam/simulator,glossary,graph/dependencies,graph/remedial,import}/route.ts` (read this session).

### DISC-1041 Exam simulator route contract

- **What it does:** curriculum/exam/simulator/route.ts (327 lines) is the timed mock exam simulator.
- **Repo placement:** `apps/web/src/server/handlers/curriculum/exam/simulator/route.ts`.
- **Rules:**
  - Implements delayed-feedback testing (the header cites Butler and Roediger 2008 as the repo's framework note, recorded descriptively), Bloom taxonomy breakdown, and post-exam card generation from missed questions; writes run inside `withTransaction`.
- **Acceptance:**
  - [ ] Missed questions generate cards transactionally.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/curriculum/exam/simulator/route.ts` shipped.
- **Dependencies:** `@learning-hub/db`; `@learning-hub/core` cloze parsing.
- **Notes:** Unlike the final exam in DISC-1038, misses here do become cards.

### DISC-1042 Course glossary route contract

- **What it does:** curriculum/glossary/route.ts (74 lines) is the course glossary: every lesson's keyTerms with a link back to the lesson and, when the term appears on a card in the course deck, that card.
- **Repo placement:** `apps/web/src/server/handlers/curriculum/glossary/route.ts`.
- **Rules:**
  - Terms come from the LHCF lesson data; card links make glossary entries a path to retrieval practice.
- **Acceptance:**
  - [ ] Every term links to its lesson.
  - [ ] Matching cards link when present.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/curriculum/glossary/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` curriculum and card tables.
- **Notes:** Glossary-to-retrieval is the recorded design intent.

### DISC-1043 Concept dependencies route contract

- **What it does:** curriculum/graph/dependencies/route.ts (58 lines) manages concept prerequisite edges in the DAG.
- **Repo placement:** `apps/web/src/server/handlers/curriculum/graph/dependencies/route.ts`.
- **Rules:**
  - Adding an edge that would create a cycle raises `ConceptCycleError`; listing and removal go through the same db repos.
- **Acceptance:**
  - [ ] Cyclic edges are refused.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/curriculum/graph/dependencies/route.ts` shipped.
- **Dependencies:** `@learning-hub/db` concept dependency repos.
- **Notes:** Same DAG discipline as GKT edges in PLAT-1545.

### DISC-1044 Remedial graph route contract

- **What it does:** curriculum/graph/remedial/route.ts (114 lines) evaluates remedial prerequisite blocks.
- **Repo placement:** `apps/web/src/server/handlers/curriculum/graph/remedial/route.ts`.
- **Rules:**
  - GET with a conceptId returns an honest verdict from real skill mastery matched by name; POST evaluates caller-supplied nodes for programmatic flows; evaluation delegates to core `evaluateRemedialPause`.
- **Acceptance:**
  - [ ] Verdicts derive from real mastery rows.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/curriculum/graph/remedial/route.ts` shipped.
- **Dependencies:** `@learning-hub/core/knowledge-graph`; `@learning-hub/db`.
- **Notes:** Real mastery, never samples, the same honesty rule as PLAT-1549.

### DISC-1045 Curriculum import route contract

- **What it does:** curriculum/import/route.ts (76 lines) imports a course from text (pasted AI reply or file contents) in JSON, YAML, or Markdown LHCF.
- **Repo placement:** `apps/web/src/server/handlers/curriculum/import/route.ts`.
- **Rules:**
  - dryRun true validates only and returns a preview (stats, outline, whether it updates an existing course) for the wizard's review step; otherwise it validates and imports as an idempotent upsert by slug; validation problems are a normal 200 with ok false, not an error status.
- **Acceptance:**
  - [ ] dryRun never writes.
  - [ ] Upserts key on stable slugs.
- **Baseline:** [x] Implemented: `apps/web/src/server/handlers/curriculum/import/route.ts` shipped.
- **Dependencies:** `@learning-hub/core` LHCF parser; `@learning-hub/db`.
- **Notes:** Slug stability pairs with export in DISC-1039.
