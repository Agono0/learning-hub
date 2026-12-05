# Core test contracts: course authoring engine

Grounded in `packages/core/tests/{authoring-analysis,authoring-diff,authoring-packet,authoring-refactor,authoring-safety}.test.ts` (read this session).

### DISC-578 Authoring analysis contract

- **What it does:** tests/authoring-analysis.test.ts (380 lines) pins the course analyzer: rule engine, Bloom verb mapping, objective reading, and alignment.
- **Repo placement:** `packages/core/tests/authoring-analysis.test.ts` over `src/curriculum/authoring.ts`.
- **Rules:**
  - `ALL_RULES` is the closed rule set the analyzer runs; every rule has pinned behavior over fixture courses.
  - `BLOOM_LEVEL_OF_VERB` maps objective verbs to Bloom levels; the mapping table is pinned.
  - `readObjective` parses an objective into its measurable parts; `alignCourse` checks activity-to-objective alignment, and `formatCanReach` words reachability for display.
  - Analysis is pure over the course structure; the same course yields the same findings.
- **Acceptance:**
  - [ ] Each rule fires on its fixture and not on clean courses.
  - [ ] A known verb maps to its documented Bloom level.
- **Baseline:** [x] Implemented: `packages/core/tests/authoring-analysis.test.ts` shipped.
- **Dependencies:** DISC-559, PLAT-1119.
- **Notes:** Analysis is the authoring studio's reviewer; pinned rules keep its advice stable across releases.

### DISC-579 Authoring diff contract

- **What it does:** tests/authoring-diff.test.ts (163 lines) pins course diffs: `diffCourses`, `describeChange`, `fieldChanges`, `sharedOrderDiffers`, and `diffToMarkdown`.
- **Repo placement:** `packages/core/tests/authoring-diff.test.ts` over `src/curriculum/authoring.ts`.
- **Rules:**
  - `diffCourses` computes structural differences between two course versions; `fieldChanges` enumerates changed fields precisely.
  - `describeChange` words each change for humans; `diffToMarkdown` renders the whole diff as reviewable markdown.
  - `sharedOrderDiffers` detects pure reordering distinctly from content change; a reorder is its own change kind.
  - Diffs are deterministic and symmetric-safe: identical courses diff empty.
- **Acceptance:**
  - [ ] Identical courses produce an empty diff.
  - [ ] A reorder is reported as a reorder.
  - [ ] The markdown rendering covers every change.
- **Baseline:** [x] Implemented: `packages/core/tests/authoring-diff.test.ts` shipped.
- **Dependencies:** DISC-559.
- **Notes:** Reviewable diffs are what make course collaboration auditable; the markdown path feeds review surfaces directly.

### DISC-580 Authoring packet contract

- **What it does:** tests/authoring-packet.test.ts (224 lines) pins packet building and its HTML safety layer: `buildPacket`, `escapeHtml`, `htmlHasActiveContent`, `renderMarkdownSafe`, `safeUrl`, and `stripControl`.
- **Repo placement:** `packages/core/tests/authoring-packet.test.ts` over `src/curriculum/authoring.ts`.
- **Rules:**
  - `buildPacket` assembles the distributable course packet; its structure is pinned.
  - `renderMarkdownSafe` renders authored markdown with active content stripped; `htmlHasActiveContent` detects scripts and handlers, and `escapeHtml`, `safeUrl`, and `stripControl` sanitize their layers.
  - A packet containing hostile markup renders inert; sanitization is pinned with attack fixtures.
  - URLs are scheme-checked by `safeUrl`; javascript: and data: URLs never survive.
- **Acceptance:**
  - [ ] A packet with a script tag renders inert.
  - [ ] A javascript: URL is neutralized.
  - [ ] Control characters are stripped.
- **Baseline:** [x] Implemented: `packages/core/tests/authoring-packet.test.ts` shipped.
- **Dependencies:** DISC-559; channel publish (DISC-533) consumes packets.
- **Notes:** Authored content is untrusted content the moment it crosses devices; the packet layer is where it gets sanitized.

### DISC-581 Authoring refactor contract

- **What it does:** tests/authoring-refactor.test.ts (311 lines) pins the refactor engine: `applyRefactor`, `describeRefactor`, and `previewRefactor` over the `RefactorOp` type.
- **Repo placement:** `packages/core/tests/authoring-refactor.test.ts` over `src/curriculum/authoring.ts`.
- **Rules:**
  - `previewRefactor` shows exactly what an op would change without changing it; preview and apply agree.
  - `applyRefactor` applies an op transactionally over the course structure; a failed apply leaves the course untouched.
  - `describeRefactor` words the op for confirmation UI; the wording is pinned per op kind.
  - The op set is closed (`RefactorOp` union); unknown ops are rejected at the boundary.
- **Acceptance:**
  - [ ] Preview equals apply for every op kind.
  - [ ] A failing op leaves the course unchanged.
  - [ ] An unknown op kind is rejected.
- **Baseline:** [x] Implemented: `packages/core/tests/authoring-refactor.test.ts` shipped.
- **Dependencies:** DISC-559, PLAT-1119.
- **Notes:** Preview-equals-apply is the trust property for destructive-feeling edits on user-authored courses.

### DISC-582 Authoring safety contract

- **What it does:** tests/authoring-safety.test.ts (137 lines) pins the safety invariants of refactoring and merging, centered on reference integrity (rename-skill and friends).
- **Repo placement:** `packages/core/tests/authoring-safety.test.ts` over `src/curriculum/authoring.ts`.
- **Rules:**
  - Renaming a skill updates every reference to it; dangling references after a refactor are a failure, not a warning.
  - `applyResolutions` and `mergeCourses` preserve reference integrity through conflict resolution.
  - Safety checks run on the result, not the intent: the post-refactor course validates against the schema.
  - A refactor that would break references refuses rather than damage the course.
- **Acceptance:**
  - [ ] A renamed skill leaves zero dangling references.
  - [ ] A reference-breaking op refuses.
  - [ ] Post-merge courses validate.
- **Baseline:** [x] Implemented: `packages/core/tests/authoring-safety.test.ts` shipped.
- **Dependencies:** DISC-581, DISC-559.
- **Notes:** Reference integrity is where course merges go wrong in the wild; it gets its own suite because the failure is silent data rot.
