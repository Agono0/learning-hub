# Device sync: core modules Q (metrics, model inquiry, motivation, multimodal, notes)

**Status:** reachable - `packages/core/src/metrics.ts` exists and the import graph reaches it; `packages/core/tests/metrics.test.ts` imports it; not driven in a browser.

Grounded in `packages/core/src/{metrics.ts,model-inquiry/index.ts,motivation.ts,multimodal/index.ts,notes.ts}` (read this session).

### DISC-1131 Metrics geometry contract

- **What it does:** `packages/core/src/metrics.ts` (244 lines) is per-day metric records, aggregates, hand-rolled line-chart geometry, and the weeks-aligned activity heatmap.
- **Repo placement:** `packages/core/src/metrics.ts`.
- **Rules:**
  - One record shape (day, value) covers every daily series so charts are series-agnostic; pure module with no I/O and no clock reads (today is always a parameter); geometry outputs are normalized coordinates for viewBox-space SVG.
  - The header's S3-19, S3-30, and S3-89 ticket labels are recorded descriptively.
- **Acceptance:**
  - [ ] No clock reads inside the module.
  - [ ] Geometry outputs normalized coordinates.
- **Baseline:** [x] Implemented: `packages/core/src/metrics.ts` shipped.
- **Dependencies:** None.
- **Notes:** Engine behind DISC-997's charts.

### DISC-1132 Model inquiry engine contract

- **What it does:** `packages/core/src/model-inquiry/` is the model inquiry domain, barreling its engine.
- **Repo placement:** `packages/core/src/model-inquiry/`.
- **Rules:**
  - The one-line shim re-exports the directory, whose index re-exports `model-inquiry-engine`.
- **Acceptance:**
  - [ ] The engine exports through the barrel.
- **Baseline:** [x] Implemented: `packages/core/src/model-inquiry/` shipped.
- **Dependencies:** None.
- **Cross-references:** DISC-693 pins the test file.
- **Notes:** Serves the model-inquiry studio in DISC-960's cohort.

### DISC-1133 Motivation contract

- **What it does:** `packages/core/src/motivation.ts` (456 lines) is motivation: daily quests, achievements, levels, fresh-start framing, WOOP goals.
- **Repo placement:** `packages/core/src/motivation.ts`.
- **Rules:**
  - The design is recorded as white-hat: quests are a small deterministic menu, not a variable-reward slot machine; achievements encode real learning milestones, never raw time-on-app; deterministic per date, so server and client agree without sharing state.
- **Acceptance:**
  - [ ] Same date plus inputs yields the same quests.
  - [ ] No achievement rewards raw time.
- **Baseline:** [x] Implemented: `packages/core/src/motivation.ts` shipped.
- **Dependencies:** `./streaks` (read-only).
- **Notes:** The anti-slot-machine rule is recorded.

### DISC-1134 Multimodal ingestion contract

- **What it does:** `packages/core/src/multimodal/index.ts` (360 lines) is the universal multi-modal ingestion core domain.
- **Repo placement:** `packages/core/src/multimodal/`.
- **Rules:**
  - Recorded capabilities: YouTube and lecture transcript segmenting into timestamped flashcards, academic PDF and ArXiv parsing into LaTeX cards, and GitHub repository analysis into syntax clozes and architecture tours; pure and deterministic with no I/O: the ingest route previews and the learner saves through the validated bulk card path.
- **Acceptance:**
  - [ ] Preview-then-save holds for all three sources.
- **Baseline:** [x] Implemented: `packages/core/src/multimodal/` shipped.
- **Dependencies:** None.
- **Notes:** Engine behind the multimodal ingest in DISC-960's cohort.

### DISC-1135 Notes layer contract

- **What it does:** `packages/core/src/notes.ts` (257 lines) is the notes layer: Tana-style supertag templates, Zettelkasten backlinks, RemNote-style bullet-card sync planning, and wikilink parsing (patterns recorded descriptively).
- **Repo placement:** `packages/core/src/notes.ts`.
- **Rules:**
  - Pure logic: the DB layer applies the plans; supertag keys validate against BIBLIDEF, DEFINITION, THEOREM, PERSON, BOOK, CORNELL.
- **Acceptance:**
  - [ ] Supertags validate against the key set.
  - [ ] Plans are data, applied by the DB layer.
- **Baseline:** [x] Implemented: `packages/core/src/notes.ts` shipped.
- **Dependencies:** None.
- **Notes:** Engine behind DISC-1063 and PLAT-1519.
