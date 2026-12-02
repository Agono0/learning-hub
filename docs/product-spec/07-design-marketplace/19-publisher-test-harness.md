# 07.19 Design marketplace: a testing harness for publishers

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `packages/core/src/design-tokens/index.ts` (`contrastRatio`, `assertAA`, OKLab conversion, `parseCssCustomProperties`) and `apps/web/app/globals.css` (token families). Everything below is our design unless a Sources line says otherwise. The harness runs locally; it needs no paid testing service.

### MKT-1800 What the harness runs

- **Parent / sub-features:** child of MKT-1200, children MKT-1800.1 (checks), MKT-1800.2 (fixtures), MKT-1800.3 (report)
- **What it does:** A publisher can run the same checks the review uses against their own theme at any time, on fixed fixture pages, before submitting.
- **Rules and edge cases:**
  - 1. Runs: contrast on all six pairs per mode, focus ring contrast, print set derivation and print contrast, 200 percent scaling on the fixtures, forced colors rendering, and the token diff against the last published version.
  - 2. Fixtures are fixed pages shipped with the app: a dashboard, a long page, a table heavy page, a form, a session screen and an Arabic page.
  - 3. The report gives pass, warn or fail per check with the failing token or element named.
  - 4. Running the harness never uploads anything and never touches the published theme.
  - 5. The report can be exported as text and attached to a submission or a bug report.
  - 6. The same code path runs in the review pipeline, so a publisher cannot pass locally and fail in review for the same reason.
  - 7. The harness runs offline for everything except fetching the last published version for the diff, which it skips with a note when offline.
- **Data:** harness report per run.
- **API and events:** none.
- **UI:** a run button with a per check report.
- **Repo placement:** Not built. `packages/core/src/design-tokens/` holds `print-check.ts`, `print.ts`, `pdf-export.ts`, `document-layouts.ts`, `block-appearance.ts` and `index.ts`; there is no harness and no fixture runner. The harness belongs in `runHarness` in `packages/core/src/design-tokens/harness.ts` (new).
- **Dependencies:** MKT-1200, MKT-1104.
- **Acceptance:**
  - [ ] Six checks run on six fixtures.
  - [ ] Nothing uploads.
  - [ ] Same code path as review.
  - [ ] Offline works with the diff skipped and noted.
- **Test plan:** unit (one fixture per check), UI (run and export the report), handler (parity with review results).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/design-tokens/index.ts` already provides the contrast and parsing functions a harness would call; no harness exists.
- **Arabic and RTL:** The Arabic fixture is part of the run, so shaping, line height and numerals are exercised.

### MKT-1801 Rendering fixtures for the harness

- **Parent / sub-features:** child of MKT-1800, children MKT-1801.1 (content), MKT-1801.2 (states), MKT-1801.3 (sizes)
- **What it does:** The fixtures contain the states and text shapes that break themes, so the harness finds real problems rather than a clean sample.
- **Rules and edge cases:**
  - 1. Each fixture includes default, hover, focus, selected, disabled, error and empty states.
  - 2. Text shapes: long words, mixed Arabic and Latin, numbers with locale digits, a long unbroken URL and a table with numeric columns.
  - 3. Sizes: each fixture renders at 360, 768, 1280 and 1920 px wide.
  - 4. Images include a very bright and a very dark image, so scrims and overlays are exercised.
  - 5. Charts use the theme's accent tokens so a low contrast series is visible.
  - 6. Fixtures are versioned with the app and a change to a fixture is noted in the harness report.
  - 7. Fixtures never contain real user data.
- **Data:** fixture definitions in the repo.
- **API and events:** none.
- **UI:** a fixture picker in the harness.
- **Repo placement:** fixture files, harness module.
- **Dependencies:** MKT-1800.
- **Acceptance:**
  - [ ] Seven states per fixture.
  - [ ] Four widths.
  - [ ] Bright and dark images included.
  - [ ] Fixtures versioned.
- **Test plan:** visual (all fixtures under a neutral theme), unit (fixture version in the report).
- **Sources:** our design.
- **Baseline:** `[ ]` no fixtures.
- **Arabic and RTL:** Fixtures include an Arabic page and mixed direction paragraphs by design.

### MKT-1802 Automated screenshot diff

- **Parent / sub-features:** child of MKT-1800, children MKT-1802.1 (baseline), MKT-1802.2 (diff), MKT-1802.3 (threshold)
- **What it does:** The harness captures fixture screenshots and compares them with the previous run, so an unintended visual change is visible before publishing.
- **Rules and edge cases:**
  - 1. The first run stores a baseline per fixture per width per mode in local storage.
  - 2. Later runs produce a diff image and a changed pixel percentage per fixture.
  - 3. A change above 1 percent of pixels is flagged, and the report shows the diff image side by side.
  - 4. The publisher can accept a new baseline explicitly; acceptance is per fixture, never global.
  - 5. Diffing ignores anti aliasing noise by comparing at a small blur, so font rendering differences do not create false positives.
  - 6. Baselines are local and never uploaded; a review runs its own baseline.
  - 7. The diff never runs during a publish; it is a pre publish tool only.
- **Data:** local baseline images and diff results.
- **API and events:** none.
- **UI:** a diff viewer with accept baseline per fixture.
- **Repo placement:** harness module, local storage.
- **Dependencies:** MKT-1801.
- **Acceptance:**
  - [ ] Baseline per fixture, width and mode.
  - [ ] 1 percent threshold.
  - [ ] Per fixture acceptance.
  - [ ] No false positives from font rendering.
- **Test plan:** visual (deliberate change and check the diff), unit (threshold math).
- **Sources:** our design.
- **Baseline:** `[ ]` no screenshot diff.
- **Arabic and RTL:** Arabic fixtures are diffed like any other; baselines are stored per direction.

### MKT-1803 Contrast report detail

- **Parent / sub-features:** child of MKT-1800, children MKT-1803.1 (detail), MKT-1803.2 (fix), MKT-1803.3 (export)
- **What it does:** The harness contrast report names every failing pair with its ratio, the token responsible and a suggested fix.
- **Rules and edge cases:**
  - 1. Each failure shows the foreground and background tokens, the ratio, the target and the mode.
  - 2. The suggested fix is the smallest lightness change in OKLab that passes, with the step count.
  - 3. A fix that would need more than 8 steps suggests changing the background instead, and says why.
  - 4. Applying a fix from the report writes to the draft, not the published theme, and is undoable.
  - 5. The report groups failures by token so one bad token is fixed once.
  - 6. The export lists every pair including passing ones, so the report can be attached as evidence.
  - 7. The report never changes anything without the user pressing a fix action.
- **Data:** contrast report object.
- **API and events:** none.
- **UI:** a grouped list with per token fix actions.
- **Repo placement:** harness module, theme editor.
- **Dependencies:** MKT-1800, MKT-1103.
- **Acceptance:**
  - [ ] Ratio, target and mode per failure.
  - [ ] Smallest passing fix with step count.
  - [ ] Fixes write to the draft and undo.
  - [ ] Export includes passing pairs.
- **Test plan:** unit (fix computation), UI (apply a fix and undo).
- **Sources:** our design.
- **Baseline:** `[x]` `contrastRatio` and `assertAA` exist; a grouped report with fixes does not.
- **Arabic and RTL:** Token names stay as identifiers; the report text is translated.

### MKT-1804 Scaling and forced colors report

- **Parent / sub-features:** child of MKT-1800, children MKT-1804.1 (scaling), MKT-1804.2 (forced), MKT-1804.3 (evidence)
- **What it does:** The harness checks 200 percent text scaling and forced colors rendering and reports clipping, overflow and lost hierarchy by fixture.
- **Rules and edge cases:**
  - 1. Scaling runs at 200 percent on each fixture and flags any element whose content is clipped or that causes horizontal scrolling.
  - 2. Forced colors runs with the system palette emulated and flags elements that lose their border or become invisible.
  - 3. Each finding names the fixture, the width and the element.
  - 4. Screenshots of the failing fixtures are captured and stored with the report.
  - 5. A theme with no findings states that both checks passed, with the fixture list.
  - 6. Findings are informational for the publisher but become review evidence when submitted (MKT-1205).
  - 7. The report never claims these checks replace a real assistive technology test, and says so in one line.
- **Data:** scaling and forced colors findings.
- **API and events:** none.
- **UI:** a findings list with screenshots.
- **Repo placement:** harness module.
- **Dependencies:** MKT-1801, MKT-1304.
- **Acceptance:**
  - [ ] Clipping and overflow detected.
  - [ ] Forced colors findings.
  - [ ] Screenshots stored.
  - [ ] No claim of replacing real AT testing.
- **Test plan:** visual (a theme with fixed spacing), UI (findings and screenshots).
- **Sources:** our design.
- **Baseline:** `[ ]` no scaling or forced colors harness.
- **Arabic and RTL:** Arabic fixtures are included in the scaling run, since diacritics are the usual clipping cause.

### MKT-1805 Running the harness in continuous checks

- **Parent / sub-features:** child of MKT-1800, children MKT-1805.1 (ci), MKT-1805.2 (thresholds), MKT-1805.3 (artifacts)
- **What it does:** The harness also runs in the repo's own checks against the bundled first party themes, so a token change in the app cannot silently break them.
- **Rules and edge cases:**
  - 1. The check runs on every pull request that touches tokens, styles or first party themes.
  - 2. Failures block the merge when they are contrast or print failures; scaling and forced colors findings are reported as warnings.
  - 3. The run uses the same fixtures and thresholds as the publisher tool, with the same code.
  - 4. Artifacts (report text and screenshots) are stored with the check result for 30 days.
  - 5. The check must complete within 5 minutes on the reference runner; a slower run is a failure of the check itself.
  - 6. Flaky checks are fixed, not skipped: a check that fails intermittently is quarantined with an issue, and quarantine is visible.
  - 7. The check never runs against production data.
- **Data:** check results and artifacts.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** check script in the repo, harness module.
- **Dependencies:** MKT-1800, MKT-1804.
- **Acceptance:**
  - [ ] Runs on token and style changes.
  - [ ] Contrast and print failures block.
  - [ ] Same code as the publisher tool.
  - [ ] Five minute budget.
- **Test plan:** unit (check script on a deliberately broken theme), performance (run time).
- **Sources:** our design.
- **Baseline:** `[ ]` no continuous check.
- **Arabic and RTL:** The check includes the Arabic fixtures, so Arabic regressions fail the merge too.

### MKT-1806 What the harness cannot check

- **Parent / sub-features:** child of MKT-1800, children MKT-1806.1 (limits), MKT-1806.2 (statement), MKT-1806.3 (review)
- **What it does:** States the limits of automated checks plainly, so neither publishers nor users mistake a green report for proof of accessibility.
- **Rules and edge cases:**
  - 1. Not checked: screen reader output, real assistive technology behavior, cognitive load, motion sickness in real use, and readability of specific content.
  - 2. The report carries this list at the bottom, in short sentences, every time.
  - 3. The review checklist covers the parts automation cannot (MKT-1202), and the detail page says which checks came from automation and which from a reviewer.
  - 4. The harness never prints a score, a grade or a percentage of accessibility.
  - 5. A passing run is described as "automated checks passed", never as "accessible".
  - 6. The limits list is updated when a new check is added, and the date of the last update is shown.
  - 7. The wording is tested for prohibited terms by the same check as the marketplace statement (MKT-1306).
- **Data:** limits statement text.
- **API and events:** none.
- **UI:** a limits block at the bottom of every harness report.
- **Repo placement:** harness module, docs.
- **Dependencies:** MKT-1800, MKT-1300.
- **Acceptance:**
  - [ ] Five limits stated every run.
  - [ ] No score or grade.
  - [ ] Wording tested.
  - [ ] Update date shown.
- **Test plan:** copy review, unit (wording test).
- **Sources:** our design.
- **Baseline:** `[ ]` no limits statement.
- **Arabic and RTL:** The limits list is translated with the same care as the English text.
