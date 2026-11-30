# Platform Spec Entries - Root Config and Core Tests

Platform-specific entries for the platform-specific lane. Batch 178, file 3 of 3: the e2e vitest config and the packages/core test suite by group. Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### PLAT-1901 E2E vitest config contract

What it does: Root vitest.e2e.config.mjs (41 lines): the vitest config for the tests/e2e tier, resolving paths from the repo root so the tier runs outside any app package.

Repo placement: `vitest.e2e.config.mjs`.

Rules:

- The e2e tier runs from the repo root against all surfaces.

Acceptance:

- [x] Root-level e2e vitest config

Baseline: Implemented. E2E vitest config shipped.

Dependencies: DISC-1366 family (the tier it runs); DISC-1365 (the web-tier configs it complements).

Notes: Three vitest/playwright configs, three scopes: unit (packages), web (apps/web), e2e (root).

### PLAT-1902 Core tests tasks league focus contract

What it does: The three largest packages/core test groups: tasks (28 files), league (15), focus (11) - unit coverage for the SP tasks core, the leagues engine family, and the focus/timer modules.

Repo placement: `packages/core/tests/` (tasks-_, league_, focus-* groups).

Rules:

- One test file per core module behavior, named for its subject.

Acceptance:

- [x] Fifty-four-file coverage across the three largest groups

Baseline: Implemented. Core tasks/league/focus tests shipped.

Dependencies: DISC-529 tasks core; DISC-1321 family leagues; DISC-1361 global timer.

Notes: Group sizes track feature size: the tasks system is the biggest core surface.

### PLAT-1903 Core tests share authoring arena contract

What it does: The middle core test groups: share (9 files: share channels), authoring (7: course authoring), arena (7: the arena engine family).

Repo placement: `packages/core/tests/` (share-_, authoring-_, arena-* groups).

Rules:

- Same per-subject naming as the large groups.

Acceptance:

- [x] Twenty-three-file coverage across the middle groups

Baseline: Implemented. Core share/authoring/arena tests shipped.

Dependencies: share channels vein; course authoring vein; arena vein.

Notes: Arena's seven mirror its engine's settlement rules getting per-rule pins.

### PLAT-1904 Core tests knowledge cognitive course anki contract

What it does: The knowledge and learning-science core test groups: knowledge (6 files: knowledge graph/space), cognitive (6: cognitive engines), course (5), anki (5) - plus the anki-import subdirectory (compat, fixtures, golden-current, map, skip-reasons, stock-divider, template-parse, template-render).

Repo placement: `packages/core/tests/` (knowledge-_, cognitive-_, course-_, anki_ groups and anki-import/).

Rules:

- anki-import gets its own subdirectory with golden fixtures.

Acceptance:

- [x] Twenty-two group files plus the anki-import fixture suite

Baseline: Implemented. Core knowledge/cognitive/course/anki tests shipped.

Dependencies: PLAT-1834 traversal; PLAT-1829 curriculum engine; PLAT-1823 anki notetype.

Notes: Golden fixtures for Anki import keep a real-world format honest across parser changes.

### PLAT-1905 Core tests guards and long tail contract

What it does: The architectural guard tests and the long tail. architecture.test.ts is the Core Architecture Guard: mechanically enforces the structural invariants ARCHITECTURE.md promises for packages/core - the runtime import graph of packages/core/src is ACYCLIC (cycles make initialization order accidental: TDZ hazards, "works by hoisting luck"). archive-containment.test.ts pins the bounded-zip defenses (ArchiveLimitError, INFLATE_PUSH_CHUNK, MAX_DEFLATE_RATIO, openBoundedZip over fflate). The long tail: spatial, retention, blueprint, study, readiness, prototype, curriculum, ai, weakness, update, successive, self, retrieval, plugin, metacognition groups and singles (about 180 files), closing the 276-file suite.

Repo placement: `packages/core/tests/`.

Rules:

- Structural invariants are mechanically enforced, not documented-and-hoped.
- Archive handling is bounded: push-chunked inflation with a max deflate ratio.

Acceptance:

- [x] Acyclicity guard and archive-containment pins
- [x] Full 276-file suite accounted across the five group entries

Baseline: Implemented. Core guards and long-tail tests shipped.

Dependencies: ARCHITECTURE.md (the invariants' statement); the core modules under test.

Notes: An import-graph acyclicity test is the strongest version of "no cycles" - it fails the build, not the code review.

---

_Batch 178, file 3 of 3. Entries PLAT-1901 through PLAT-1905. Sources: vitest.e2e.config.mjs, packages/core/tests inventory and heads (architecture.test.ts, archive-containment.test.ts, anki-import/), 2026-11-29._
