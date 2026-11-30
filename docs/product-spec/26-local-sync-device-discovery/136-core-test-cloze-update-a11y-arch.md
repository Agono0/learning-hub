# Core test contracts: cloze fuzz, update manifests, course merge, a11y engine, architecture guard

Grounded in `packages/core/tests/{anki_cloze_fuzz,update-manifest-script,authoring-merge,a11y-wcag,architecture}.test.ts` (read this session).

### DISC-557 Anki cloze fuzz contract

- **What it does:** tests/anki_cloze_fuzz.test.ts (436 lines) fuzz-pins the Anki text layer: `parseAnkiDecks`, `parseDelimitedRows`, `parseTags`, `sanitizeAnkiHtml`, and `expandClozeCard`.
- **Repo placement:** `packages/core/tests/anki_cloze_fuzz.test.ts` over `src/anki.ts`.
- **Rules:**
  - Cloze expansion handles the full syntax space: multiple ordinals, nested hints, empty deletions; each expands to the right card set.
  - `sanitizeAnkiHtml` strips dangerous markup while preserving study-relevant formatting; the fuzz cases pin both directions.
  - Delimited-row and tag parsers never throw on adversarial input; garbage degrades to skips with reasons (DISC-549 doctrine).
  - Fuzz cases are deterministic in the suite; a regression fails the same case every run.
- **Acceptance:**
  - [ ] Every pinned cloze shape expands correctly.
  - [ ] Hostile HTML sanitizes without losing study content.
  - [ ] No fuzz input throws.
- **Baseline:** [x] Implemented: `packages/core/tests/anki_cloze_fuzz.test.ts` shipped.
- **Dependencies:** DISC-550, DISC-549.
- **Notes:** Cloze is where Anki decks get creative; fuzz coverage is what keeps odd-but-legal decks importing.

### DISC-558 Update manifest tooling contract

- **What it does:** tests/update-manifest-script.test.ts (540 lines) pins the desktop update tooling: manifest generation, diffing, patch bundles, and base URL derivation.
- **Repo placement:** `packages/core/tests/update-manifest-script.test.ts` over `src/update/index.ts` and the manifest tooling.
- **Rules:**
  - `generateManifest` produces manifests validating against `updateManifestSchema`; an invalid manifest cannot ship.
  - `diffManifests` computes version-to-version differences; `buildPatchBundle` builds the patch payload (verified by unzipping with fflate in-test).
  - `derivePatchBaseUrl` resolves where patches are fetched from; the derivation is pinned for the release layout.
  - Hashing uses node:crypto createHash; bundle integrity is content-addressed.
- **Acceptance:**
  - [ ] A generated manifest validates against the schema.
  - [ ] A patch bundle unzips to the expected files.
  - [ ] The derived base URL matches the release layout.
- **Baseline:** [x] Implemented: `packages/core/tests/update-manifest-script.test.ts` shipped.
- **Dependencies:** PLAT-920 family (Tauri updater).
- **Notes:** Update tooling bugs brick installs; the suite tests the bundle bytes, not just the code paths.

### DISC-559 Course authoring merge contract

- **What it does:** tests/authoring-merge.test.ts (246 lines) pins three-way course merges: `diffCourses`, `mergeCourses`, and `applyResolutions` over authoring fixtures.
- **Repo placement:** `packages/core/tests/authoring-merge.test.ts` over `src/curriculum/authoring.ts`.
- **Rules:**
  - A merge where nothing changed is clean: status clean, zero conflicts, validation ok.
  - Conflicting edits surface as conflicts with both sides preserved; nothing is silently dropped.
  - `applyResolutions` applies the user's conflict choices to produce the merged course; the result validates against the course schema.
  - Fixtures come from `authoring-fixtures` (`edit`, `makeCourse`), so merge cases are reproducible.
- **Acceptance:**
  - [ ] No-change merge is clean.
  - [ ] A conflicting edit produces a conflict record.
  - [ ] A resolved merge validates.
- **Baseline:** [x] Implemented: `packages/core/tests/authoring-merge.test.ts` shipped.
- **Dependencies:** DISC-502 (curriculum import), DISC-449 (merge doctrine).
- **Notes:** Course merge is user-facing data merge; silent drops here would eat authored content.

### DISC-560 A11y engine contract

- **What it does:** tests/a11y-wcag.test.ts (288 lines) pins the core accessibility engine: WCAG contrast, announcer queues, flashcard a11y state, and roving tabindex.
- **Repo placement:** `packages/core/tests/a11y-wcag.test.ts` over `src/a11y.ts`.
- **Rules:**
  - `checkWcagContrast` and `getWcagConformance` compute contrast and conformance levels; the math is pinned against known color pairs.
  - The announcer queue (`createAnnouncerQueue`, `enqueueAnnouncement`, `dequeueAnnouncement`) serializes screen-reader announcements; ordering and draining are pinned.
  - Flashcard a11y state (`createFlashcardA11yState`, `flipCardA11y`, `getFlashcardA11yAttributes`) produces the ARIA attributes for each card face.
  - Roving tabindex (`createRovingTabindexState`, `handleRovingKey`) implements the keyboard pattern; arrow handling moves the roving stop exactly.
- **Acceptance:**
  - [ ] Known color pairs yield their WCAG levels.
  - [ ] Announcements dequeue in enqueue order.
  - [ ] Arrow keys move the roving stop correctly.
- **Baseline:** [x] Implemented: `packages/core/tests/a11y-wcag.test.ts` shipped.
- **Dependencies:** PLAT-1036, PLAT-987.
- **Notes:** A11y logic lives in core so every host inherits the same behavior; the engine tests are where a11y regressions are cheapest to catch.

### DISC-561 Core architecture guard contract

- **What it does:** tests/architecture.test.ts (201 lines) mechanically enforces the structural invariants ARCHITECTURE.md promises for packages/core.
- **Repo placement:** `packages/core/tests/architecture.test.ts` over `packages/core/src`.
- **Rules:**
  - The runtime import graph of packages/core/src is acyclic: cycles make initialization order accidental, and every host imports this barrel, so a cycle here is a cycle for everyone. Type-only edges are erased at runtime and deliberately not counted.
  - Core imports no workspace package (`@learning-hub/db` and friends); the dependency arrow points inward only.
  - The guard walks real source files; a new cycle or outward import fails the build, not just a document.
  - The invariants mirror ARCHITECTURE.md; the doc and the guard must move together.
- **Acceptance:**
  - [ ] The import graph has no runtime cycles.
  - [ ] No core file imports another workspace package.
  - [ ] A deliberately introduced cycle fails the suite.
- **Baseline:** [x] Implemented: `packages/core/tests/architecture.test.ts` shipped.
- **Dependencies:** PLAT-982 (shared core doctrine), PLAT-1050.
- **Notes:** Architecture rules that are only documented rot; this guard makes the two load-bearing ones executable.
