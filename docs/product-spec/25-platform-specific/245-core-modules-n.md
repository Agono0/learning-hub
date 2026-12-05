# Platform: core modules N (core barrel, ingest, inquiry, insights, interactivity)

**Status:** reachable - `packages/core/src/index.ts` exists and the import graph reaches it; `packages/core/tests/ingest.test.ts` imports it; not driven in a browser.

Grounded in `packages/core/src/{index.ts,ingest.ts,inquiry/index.ts,insights.ts,interactivity/index.ts}` (read this session).

### PLAT-1635 Core barrel contract

- **What it does:** `packages/core/src/index.ts` (162 lines) is the core barrel: one export line per module, grouped by domain.
- **Repo placement:** `packages/core/src/index.ts`.
- **Rules:**
  - Re-exports every public module from types and the learning core through the studios; new modules add one line here.
- **Acceptance:**
  - [ ] Every public module is reachable from the barrel.
- **Baseline:** [x] Implemented: `packages/core/src/index.ts` shipped.
- **Dependencies:** All core modules.
- **Notes:** The single import surface for `@learning-hub/core`.

### PLAT-1636 Ingest engine contract

- **What it does:** `packages/core/src/ingest.ts` (561 lines) is runtime-neutral multi-format reading ingestion plus SQ3R helpers.
- **Repo placement:** `packages/core/src/ingest.ts`.
- **Rules:**
  - Pure TypeScript plus fflate with zero node, fs, or DOMParser imports, so identical extraction runs in Node API routes, web workers (Windows/Android Tauri OPFS), CLI, and MCP; formats: EPUB (ZIP container through OPF manifest and spine to clean Markdown) and web HTML articles (article/main/body extraction).
- **Acceptance:**
  - [ ] No platform-specific imports.
  - [ ] EPUB extraction follows the spine order.
- **Baseline:** [x] Implemented: `packages/core/src/ingest.ts` shipped.
- **Dependencies:** fflate; `./html-scan`.
- **Notes:** Engine behind PLAT-1577.

### PLAT-1637 Inquiry engine contract

- **What it does:** `packages/core/src/inquiry/` is the inquiry domain, barreling the inquiry engine.
- **Repo placement:** `packages/core/src/inquiry/`.
- **Rules:**
  - The one-line shim re-exports the directory, whose index re-exports `inquiry-engine`.
- **Acceptance:**
  - [ ] The engine exports through the barrel.
- **Baseline:** [x] Implemented: `packages/core/src/inquiry/` shipped.
- **Dependencies:** None.
- **Cross-references:** DISC-661 pins the test file.
- **Notes:** Serves the inquiry studio in PLAT-1465's cohort.

### PLAT-1638 Insights correlation contract

- **What it does:** `packages/core/src/insights.ts` (199 lines) is learning insights: pure correlation math joining body metrics (sleep, exercise, mood) with learning metrics (retention, review volume, focus minutes).
- **Repo placement:** `packages/core/src/insights.ts`.
- **Rules:**
  - Recorded honesty rules: small samples are labelled, correlation never implies causation, and every statement is generated from the numbers, never embellished.
- **Acceptance:**
  - [ ] Small samples carry labels.
  - [ ] No causal claims from correlations.
- **Baseline:** [x] Implemented: `packages/core/src/insights.ts` shipped.
- **Dependencies:** None.
- **Notes:** The honesty rules match the physiology module's spirit per the header.

### PLAT-1639 Interactivity engine contract

- **What it does:** `packages/core/src/interactivity/` is the interactivity domain, barreling the element interactivity engine.
- **Repo placement:** `packages/core/src/interactivity/`.
- **Rules:**
  - The one-line shim re-exports the directory, whose index re-exports `element-interactivity-engine`.
- **Acceptance:**
  - [ ] The engine exports through the barrel.
- **Baseline:** [x] Implemented: `packages/core/src/interactivity/` shipped.
- **Dependencies:** None.
- **Notes:** Element interactivity is the recorded framework name.
