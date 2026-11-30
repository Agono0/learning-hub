# Web test-encoded contracts: design gates, blueprints studio, course path, course authoring

Grounded in `apps/web/tests/{design-laws,design-token-contrast,blueprints-studio,course-path-studio,course-authoring}.test.ts` (read this session).

### PLAT-1115 Design laws gate contract

- **What it does:** tests/design-laws.test.ts (116 lines) is the design-law gate: greps that mechanically encode the mechanically checkable bans from docs/ui-design-signature.md and the ui-ux plan acceptance criteria.
- **Repo placement:** `apps/web/tests/design-laws.test.ts`.
- **Rules:**
  - The gate greps the codebase for banned patterns; a ban that is mechanically checkable is mechanically checked.
  - Bans trace to the design document sections they enforce; the test names the sections, so the doc and the gate move together.
  - A new violation fails the suite at the exact file and line; there is no warning tier.
  - The gate complements contrast checking (PLAT-1116): laws cover structure and patterns, contrast covers color.
- **Acceptance:**
  - [ ] A seeded banned pattern fails the gate.
  - [ ] Every ban names its source section.
- **Baseline:** [x] Implemented: `apps/web/tests/design-laws.test.ts` shipped.
- **Dependencies:** PLAT-965 (design system).
- **Notes:** Grep gates are crude and effective: they make style-guide drift a build failure instead of a review argument.

### PLAT-1116 Design token contrast contract

- **What it does:** tests/design-token-contrast.test.ts (194 lines) pins color contrast across the design tokens: `assertAA`, `collectVars`, `contrastRatio`, `mixOklab`, and `parseColor`.
- **Repo placement:** `apps/web/tests/design-token-contrast.test.ts` over the token tooling.
- **Rules:**
  - `contrastRatio` computes WCAG ratios; `assertAA` fails any token pair below AA.
  - `collectVars` gathers the actual token variables from the stylesheets, so the check covers the shipped theme, not a copy.
  - `mixOklab` and `parseColor` handle the color math in OKLab space; parsing and mixing are pinned against known values.
  - Both themes' token pairs are covered; a theme change that breaks contrast fails here.
- **Acceptance:**
  - [ ] Every text-on-background token pair meets AA.
  - [ ] Known color pairs yield their documented ratios.
- **Baseline:** [x] Implemented: `apps/web/tests/design-token-contrast.test.ts` shipped.
- **Dependencies:** PLAT-1115, DISC-560 (a11y engine), PLAT-1036.
- **Notes:** Contrast checked at the token layer catches accessibility failures before any component ships them.

### PLAT-1117 Blueprints studio contract

- **What it does:** tests/blueprints-studio.test.ts (117 lines) pins the Blueprint studio: storage keys, the history panel, and the storage notice.
- **Repo placement:** `apps/web/tests/blueprints-studio.test.ts` over `src/components/blueprints/BlueprintStudio.tsx`.
- **Rules:**
  - `BLUEPRINT_STORAGE_KEY` and `BLUEPRINT_STORAGE_KEY_V2` are pinned: blueprint persistence is versioned, and the v1-to-v2 handling is part of the contract.
  - `HistoryPanel` renders blueprint history from stored state; `StorageNotice` tells the user where blueprints live (device-local).
  - Stored junk degrades safely per the storage doctrine (PLAT-1058 pattern).
  - The studio renders via SSR where applicable; storage reads are effect-only.
- **Acceptance:**
  - [ ] Both storage keys are honored.
  - [ ] The storage notice renders.
  - [ ] Corrupt stored blueprints degrade safely.
- **Baseline:** [x] Implemented: `apps/web/tests/blueprints-studio.test.ts` shipped.
- **Dependencies:** PLAT-1058, PLAT-987.
- **Notes:** Versioned storage keys are how client-side data survives schema changes without a migration framework.

### PLAT-1118 Course path studio contract

- **What it does:** tests/course-path-studio.test.ts (273 lines) pins the CoursePathStudio: lesson list, levels note, and the path rendering over real course data.
- **Repo placement:** `apps/web/tests/course-path-studio.test.ts` over the course path components.
- **Rules:**
  - `CoursePathStudio`, `LessonList`, and `LevelsNote` render the course path from the curriculum data (DISC-502 structures).
  - Lesson states (done, current, locked) derive from the learning repos (DISC-503); the studio never tracks its own progress.
  - The levels note communicates the course's level structure honestly.
  - SSR rendering covers the studio surfaces.
- **Acceptance:**
  - [ ] The path renders lessons in order with correct states.
  - [ ] Progress shown matches repo state.
- **Baseline:** [x] Implemented: `apps/web/tests/course-path-studio.test.ts` shipped.
- **Dependencies:** DISC-502, DISC-503, PLAT-987.
- **Notes:** The path is where the curriculum becomes navigable; deriving states from repos keeps it truthful.

### PLAT-1119 Course authoring studio contract

- **What it does:** tests/course-authoring.test.ts (382 lines) pins the course authoring surface: analyze, merge, refactor ops, source comparison, serialization, and packet building.
- **Repo placement:** `apps/web/tests/course-authoring.test.ts` over the authoring surface and `@learning-hub/core/curriculum/authoring`.
- **Rules:**
  - `analyzeCourse` and `mergeCourses` (core) drive the analysis and merge UI; `REFACTOR_KINDS` is the closed set of refactor operations the UI can issue.
  - `opFromForm` builds a refactor op from form input; validation happens before any course mutation.
  - `compareSources` and `mergeSources` handle multi-source authoring; `courseToText` serializes losslessly enough for round trips.
  - `loadCourse` and `makePacket` handle import and packaging; `formatBytes` words sizes for display.
- **Acceptance:**
  - [ ] A form-built op applies to the course.
  - [ ] A course serializes and re-parses.
  - [ ] An unknown refactor kind is rejected.
- **Baseline:** [x] Implemented: `apps/web/tests/course-authoring.test.ts` shipped.
- **Dependencies:** DISC-559 (merge engine), DISC-502.
- **Cross-references:** Test-side pair of DISC-932 (canonical implementation entry).
- **Notes:** Authoring is the producer side of the curriculum pipeline; the closed op set is what keeps course files well-formed.
