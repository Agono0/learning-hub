# Platform: archive scripts (math333 import, m2 stress harness, pdf extraction, adversarial anki challenger)

Grounded in `scripts/archive/{import-math333.mjs,stress-m2-fsrs-game-analytics.ts,extract-pdfs.mjs,adversarial-challenger1-anki.ts}` (read this session). These are archived one-off scripts, specced as-is.

### PLAT-1461 MATH 333 import script contract

- **What it does:** import-math333.mjs (526 lines) is the MATH 333 pilot import: a definition-first card pipeline (the header calls it Nielsen's method) building skills, a prerequisite DAG, course and lessons from the real lecture PDFs, plus FSRS cards.
- **Repo placement:** `scripts/archive/import-math333.mjs` (archived).
- **Rules:**
  - Idempotent: cleans prior partial imports and runs in one transaction; run with `node scripts/import-math333.mjs`.
  - Self-contained repo-root DB resolution walks up to 10 levels looking for a package.json containing "workspaces", the same rule as packages/db.
  - Uses better-sqlite3 directly.
- **Acceptance:**
  - [ ] Re-running after a partial import cleans and completes in one transaction.
- **Baseline:** [x] Implemented: `scripts/archive/import-math333.mjs` shipped (archived).
- **Dependencies:** better-sqlite3; the lecture PDF corpus.
- **Notes:** Archived script; kept for provenance of the pilot content.

### PLAT-1462 M2 stress harness contract

- **What it does:** stress-m2-fsrs-game-analytics.ts (581 lines) is the empirical stress harness for the milestone 2 core domain: FSRS retrievability, game accuracy and grading, and diurnal analytics.
- **Repo placement:** `scripts/archive/stress-m2-fsrs-game-analytics.ts` (archived).
- **Rules:**
  - Exercises `calculateRetrievability` from core/fsrs, `calculateMatchingAccuracy`, `gradeForAccuracy`, `calculateMatchingXp`, and `evaluateMatchingGame` from core/games, and `timeOfDayPerformance` from core/analytics.
  - Reports per-section totals of passed and failed checks.
  - The milestone label is the repo's own M2 naming, recorded descriptively.
- **Acceptance:**
  - [ ] The harness runs each section and reports pass/fail counts.
- **Baseline:** [x] Implemented: `scripts/archive/stress-m2-fsrs-game-analytics.ts` shipped (archived).
- **Dependencies:** core fsrs, games, and analytics modules.
- **Notes:** Imports core via relative paths, not the package barrel.

### PLAT-1463 PDF extraction script contract

- **What it does:** extract-pdfs.mjs (25 lines) extracts text from PDFs (the math-333 course material) for import into the app.
- **Repo placement:** `scripts/archive/extract-pdfs.mjs` (archived).
- **Rules:**
  - Usage: `node scripts/extract-pdfs.mjs <sourceDir> <outDir>`; defaults are `math-333` to `data/imports/math333`.
  - Extraction uses unpdf's `getDocumentProxy` and `extractText` with merged pages; output dir is created recursively.
- **Acceptance:**
  - [ ] Each PDF in the source dir produces a text file in the output dir.
- **Baseline:** [x] Implemented: `scripts/archive/extract-pdfs.mjs` shipped (archived).
- **Dependencies:** unpdf.
- **Notes:** Feeds the import pipeline in PLAT-1461.

### PLAT-1464 Adversarial anki challenger contract

- **What it does:** adversarial-challenger1-anki.ts (575 lines) is the adversarial test challenger for anki import and card handling.
- **Repo placement:** `scripts/archive/adversarial-challenger1-anki.ts` (archived).
- **Rules:**
  - Exercises `parseAnkiDecks`, `parseDelimitedRows`, and `expandClozeCard` from core/anki, plus `validateCardContent`, `parseCloze`, and `evaluateClozeAnswer` from core/cards.
  - Runs a check accumulator that records total and failed checks, printing the first 15 failures with details.
- **Acceptance:**
  - [ ] Failures print with descriptions, capped at 15 detailed entries.
- **Baseline:** [x] Implemented: `scripts/archive/adversarial-challenger1-anki.ts` shipped (archived).
- **Dependencies:** core anki and cards modules via relative paths.
- **Notes:** The anki import paths this challenges are covered in the DISC-837..838 series.
