# 16.9 Accessibility testing, audits and regression gates

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Existing tests referenced here are the ones named in the tree: `apps/web/tests/a11y-contract.test.ts`, `a11y-compliance.test.ts`, `packages/core/tests/a11y-wcag.test.ts`, `design-token-contrast.test.ts`, `token-contrast.test.ts` (verified file names). Research: `../research/gap7-platform-accessibility-performance.md` section 2 (official help pages, nothing tested).

### A11-030 Automated accessibility check on every route

- **Parent / sub-features:** A11-000 audit. Children A11-031 component gallery, A11-032 manual scripts.
- **What it does:** Every route is checked automatically for missing names, missing landmarks, duplicate ids, heading order, contrast and target size, and a new violation fails the build.
- **Rules and edge cases:**
  1. The check runs on a production build with the app in a signed-in state and in a signed-out state.
  2. Each route is checked at 100 and 200 percent zoom and in both directions.
  3. A violation report names the route, the rule and the selector.
  4. Known exceptions live in a file with a reason and an owner; an exception without a reason fails the build.
  5. The exception list is capped at 20 entries so it cannot become a dumping ground.
- **Data:** none; the report is a build artifact.
- **API and events:** none.
- **UI:** no user-facing screen; the dev page lists the last run per route.
- **Repo placement:** `apps/web/tests/a11y-routes.test.ts` (new), exceptions `apps/web/tests/a11y-exceptions.ts` (new), page `apps/web/app/dev/a11y/page.tsx` (new).
- **Dependencies:** A11-004, A11-008, A11-006.
- **Acceptance:**
  - [ ] Every route is checked in both auth states.
  - [ ] Zoom and direction variants run.
  - [ ] A violation names route, rule and selector.
  - [ ] The exception list is capped and justified.
- **Test plan:** run the suite on the current app and triage the first report, then keep it green.
- **Sources:** our design; existing a11y test files are the anchor.
- **Baseline:** `[~]` contract and compliance tests exist; the per route run is `[ ]`.
- **Arabic and RTL:** the RTL variant is part of the run, not a separate job.

### A11-031 Component gallery as the test surface

- **Parent / sub-features:** A11-030.
- **What it does:** One page renders every shared component in every state (default, hover, focus, disabled, error, loading, empty, RTL, 200 percent), and tests run against that page.
- **Rules and edge cases:**
  1. Every component in `apps/web/src/ui` has a gallery entry, enforced by a test that lists the directory.
  2. Each state is a separate labeled section so a screenshot diff can name it.
  3. The gallery is reachable only in development builds.
  4. A component without a gallery entry fails a test.
  5. Screenshot baselines are stored per state and per direction.
- **Data:** none.
- **API and events:** none.
- **UI:** gallery page with anchors per component and state.
- **Repo placement:** `apps/web/app/dev/gallery/page.tsx` (new), tests `apps/web/tests/gallery-coverage.test.ts` (new).
- **Dependencies:** A11-030.
- **Acceptance:**
  - [ ] Every component has an entry.
  - [ ] Eight states render per component where they apply.
  - [ ] Screenshot baselines exist per direction.
  - [ ] The gallery is absent in production builds.
- **Test plan:** coverage test, screenshot diff run, manual review.
- **Sources:** our design.
- **Baseline:** `[ ]` no gallery exists.
- **Arabic and RTL:** every component has an RTL section, and the Arabic font is used in those sections.

### A11-032 Manual script library with dates

- **Parent / sub-features:** A11-030, A11-005.
- **What it does:** Each core flow has a written manual script with steps, expected announcements and a place to record the date, reader version and result.
- **Rules and edge cases:**
  1. Scripts cover sign-in, capture, review, reading, editing, search, settings and the exam flow.
  2. Each step states what should be announced, not only what should appear.
  3. A result is pass, pass with note, or fail with an issue link.
  4. A script older than one release line is marked stale and blocks a release claim.
  5. Scripts are plain markdown so they can be run without our tooling.
- **Data:** docs files.
- **API and events:** none.
- **UI:** accessibility page links the scripts.
- **Repo placement:** `docs/a11y-scripts/` (new), index `docs/a11y-scripts/README.md` (new).
- **Dependencies:** A11-005.
- **Acceptance:**
  - [ ] Eight flows have scripts.
  - [ ] Steps state expected announcements.
  - [ ] Results record reader and date.
  - [ ] Stale scripts are flagged.
- **Test plan:** run one script per flow with NVDA, record results.
- **Sources:** our design.
- **Baseline:** `[ ]` no scripts exist.
- **Arabic and RTL:** each script has an Arabic page variant where the flow supports Arabic.

### A11-033 Keyboard-only flow tests in CI

- **Parent / sub-features:** A11-030.
- **What it does:** The six most important flows are driven only by keyboard in CI: sign-in, create a page, clip a page, review 5 cards, search, and change a setting.
- **Rules and edge cases:**
  1. A flow fails if it needs a pointer event to complete.
  2. A flow fails if focus is lost at any step.
  3. The test records the focus path and prints it on failure.
  4. Shortcut changes must keep the flows passing.
  5. Each flow runs in both directions.
- **Data:** none.
- **API and events:** none.
- **UI:** no new screen.
- **Repo placement:** `apps/web/tests/keyboard-flows.test.ts` (new).
- **Dependencies:** A11-006, A11-022.
- **Acceptance:**
  - [ ] Six flows pass by keyboard alone.
  - [ ] Focus loss fails the flow.
  - [ ] The focus path prints on failure.
  - [ ] Both directions run.
- **Test plan:** write the flows, then keep them green.
- **Sources:** our design.
- **Baseline:** `[ ]` no keyboard flow tests exist.
- **Arabic and RTL:** the RTL run uses the same selectors and a locale switch step.

### A11-034 Screen reader smoke test with a recorded transcript

- **Parent / sub-features:** A11-030, A11-007.
- **What it does:** A smoke test captures the accessibility tree for key screens and compares it with a stored snapshot, so a regression in names or structure is visible without a human.
- **Rules and edge cases:**
  1. Snapshots cover home, editor, review, reader, inbox and settings.
  2. A snapshot diff shows added and removed nodes with their roles and names.
  3. An intentional change updates the snapshot in the same change.
  4. The test runs on a production build with the same data fixture.
  5. A snapshot over 2,000 nodes is split per region.
- **Data:** snapshot files.
- **API and events:** none.
- **UI:** no new screen.
- **Repo placement:** `apps/web/tests/a11y-tree-snapshots.test.ts` (new), snapshots under `apps/web/tests/snapshots/a11y/` (new).
- **Dependencies:** A11-030.
- **Acceptance:**
  - [ ] Six screens have snapshots.
  - [ ] Diffs list roles and names.
  - [ ] Snapshots update only with a change.
  - [ ] Large screens split per region.
- **Test plan:** create snapshots, inject a regression and check the diff.
- **Sources:** our design.
- **Baseline:** `[ ]` no tree snapshots exist.
- **Arabic and RTL:** snapshots exist for the Arabic locale on the same six screens.

### A11-035 Accessibility bug triage and severity

- **Parent / sub-features:** A11-030.
- **What it does:** An accessibility bug gets one of three severities with a stated meaning, and a severity one bug blocks a release the same way a crash does.
- **Rules and edge cases:**
  1. Severity 1: a core flow cannot be completed with assistive technology.
  2. Severity 2: a flow is possible with workaround or confusing output.
  3. Severity 3: cosmetic or minor announcement issue.
  4. Every report records the surface, the reader or browser, and the version.
  5. A severity 1 bug has an owner within one working day (proposal).
- **Data:** none; issues live in the tracker.
- **API and events:** none.
- **UI:** accessibility page states the severity scale.
- **Repo placement:** `docs/a11y-scripts/severity.md` (new).
- **Dependencies:** A11-010.
- **Acceptance:**
  - [ ] Three severities are defined with examples.
  - [ ] Severity 1 blocks a release.
  - [ ] Every report records environment.
  - [ ] The scale is published.
- **Test plan:** review one historical bug against the scale.
- **Sources:** our design.
- **Baseline:** `[ ]` no severity scale exists.
- **Arabic and RTL:** the scale page is available in Arabic.

### A11-036 Arabic accessibility test data set

- **Parent / sub-features:** A11-030, ARS-001.
- **What it does:** A fixed data set of Arabic content (short and long titles, diacritics, mixed direction, numerals in both systems) is used by every accessibility test.
- **Rules and edge cases:**
  1. The set is stored as fixtures and used by the route check, the tree snapshots and the keyboard flows.
  2. Every fixture states the expected direction and numeral system.
  3. A fixture is added when a bug is found with Arabic content.
  4. The set covers at least one right-to-left list, table, form and dialog.
  5. Fixtures never contain real personal data.
- **Data:** fixture files.
- **API and events:** none.
- **UI:** gallery section for the Arabic set.
- **Repo placement:** `apps/web/tests/fixtures/arabic-a11y/` (new).
- **Dependencies:** ARS-001, A11-031.
- **Acceptance:**
  - [ ] Four surface types are covered.
  - [ ] Each fixture states direction and numerals.
  - [ ] A new bug adds a fixture.
  - [ ] No real personal data appears.
- **Test plan:** run the set through the route check and the snapshots.
- **Sources:** our design.
- **Baseline:** `[ ]` no Arabic fixture set exists.
- **Arabic and RTL:** this entry is the Arabic data rule for tests.

### A11-037 Text scaling and zoom matrix test

- **Parent / sub-features:** A11-030, A11-009.
- **What it does:** Key screens are rendered at 100, 150 and 200 percent text scale and at 200 percent browser zoom, and the test fails on clipping, overlap or horizontal scroll.
- **Rules and edge cases:**
  1. The check measures overflow per element and reports the first offender.
  2. Overlap is detected by bounding box intersection above a 2 px tolerance.
  3. Horizontal scroll fails on any phone width.
  4. The matrix runs in both directions.
  5. Images and canvases are excluded from overlap checks but not from clipping.
- **Data:** none.
- **API and events:** none.
- **UI:** no new screen.
- **Repo placement:** `apps/web/tests/text-scale-matrix.test.ts` (new).
- **Dependencies:** A11-009, A11-030.
- **Acceptance:**
  - [ ] Three scale levels and one zoom level run.
  - [ ] The first offender is named.
  - [ ] Horizontal scroll fails on phone widths.
  - [ ] Both directions run.
- **Test plan:** run the matrix, fix the first failures, keep it green.
- **Sources:** our design.
- **Baseline:** `[ ]` no matrix exists.
- **Arabic and RTL:** Arabic text at 200 percent is part of the matrix.

### A11-038 Motion and flash safety check

- **Parent / sub-features:** A11-030, A11-002.
- **What it does:** A test asserts that no surface animates when reduce motion is on, and that no animation flashes more than three times per second.
- **Rules and edge cases:**
  1. The reduce check runs on the ten most animated routes.
  2. Flash detection counts opacity and color changes per second in a recorded frame sequence.
  3. A third-party embed is listed as an exception with a static preview.
  4. The check runs with the OS signal emulated, not with the setting only.
  5. A failure names the route and the animation source.
- **Data:** none.
- **API and events:** none.
- **UI:** no new screen.
- **Repo placement:** `apps/web/tests/motion-safety.test.ts` (new).
- **Dependencies:** A11-002, A11-030.
- **Acceptance:**
  - [ ] Ten routes run with reduce motion emulated.
  - [ ] Flash over three per second fails.
  - [ ] Embeds are listed as exceptions.
  - [ ] A failure names the source.
- **Test plan:** run the suite, add exceptions, keep it green.
- **Sources:** our design.
- **Baseline:** `[ ]` no motion test exists.
- **Arabic and RTL:** mirrored animations are covered by the same rule.

### A11-039 Accessibility release checklist

- **Parent / sub-features:** A11-030, area 22.
- **What it does:** A short checklist runs before a release: route check green, keyboard flows green, manual scripts run for the changed flows, no open severity 1, statement page current.
- **Rules and edge cases:**
  1. The checklist is a template with checkboxes and a place for the release version.
  2. Any unchecked item blocks the release note from claiming accessibility work.
  3. The checklist links the run artifacts.
  4. A release with a known severity 2 gap names it in the notes.
  5. The checklist is stored with the release, not only in a chat.
- **Data:** none.
- **API and events:** none.
- **UI:** no user-facing screen.
- **Repo placement:** `docs/a11y-scripts/release-checklist.md` (new), referenced from `.github/workflows` (existing) as a manual step.
- **Dependencies:** A11-030, A11-032, A11-035.
- **Acceptance:**
  - [ ] Five items are listed with links.
  - [ ] An unchecked item blocks the claim.
  - [ ] Severity 2 gaps are named in notes.
  - [ ] The checklist is stored per release.
- **Test plan:** run the checklist for one release, adjust wording.
- **Sources:** our design.
- **Baseline:** `[ ]` no checklist exists.
- **Arabic and RTL:** the checklist asks for the Arabic run explicitly.
