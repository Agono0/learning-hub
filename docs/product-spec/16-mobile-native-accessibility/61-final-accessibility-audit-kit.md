# 16.61 Accessibility audit kit

**Status:** reachable - `packages/core/src/a11y/wcag.ts` exists and the import graph reaches it; `packages/core/tests/a11y-wcag.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover audit checklists and release gates for accessibility. Core accessibility is 16.1.

### FNL-001 Release gate checklist

- **Parent / sub-features:** FNL-000 audit kit. Children FNL-002 to FNL-008.
- **What it does:** A one page checklist must pass before each release.
- **Rules and edge cases:**
  1. Keyboard, screen reader, zoom, contrast, motion.
  2. Owner per row.
  3. Evidence link per row.
  4. Failing row blocks release.
  5. Stored in docs.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/audit/gate.ts` (new), tests `packages/core/tests/gate.test.ts` (new)
- **Dependencies:** HLT-003
- **Acceptance:**
  - [ ] Failing row blocks.
- **Test plan:** Process review.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### FNL-002 Automated audit in CI

- **Parent / sub-features:** FNL-001.
- **What it does:** Automated accessibility checks run in CI on the key screens and fail the build on any new violation, using the contrast and ARIA engine already in the repo plus an open source rule set.
- **Rules and edge cases:**
  1. Contrast checks use `checkWcagContrast(ratio, level, options)` with thresholds from `CONTRAST_THRESHOLDS` (AA normal 4.5, AA large 3.0, UI component 3.0, AAA normal 7.0, AAA large 4.5, verified).
  2. The design token pairs (text on surface per theme) are enumerated and each pair is tested at AA; AAA pairs are reported, not blocking.
  3. Composite widgets are checked with `validateAriaAttributes` for dialog, tablist, tab, slider and switch.
  4. An open source rule engine is run on rendered pages of 8 key screens (tool choice not verified, no paid service).
  5. A baseline file `a11y-baseline.json` lists known old violations by rule and selector; a new one fails, a removed one must be deleted from the baseline.
  6. Report artifact is attached to the CI run as JSON and a short text summary.
  7. The check runs in under 3 minutes (proposal) on the web build only; native has a manual script (FNL-003).
- **Data:** `a11y-baseline.json` `[{screen, rule, selector, since_commit}]` in the repo, and a CI artifact `a11y-report.json`.
- **API and events:** none. CI script `scripts/a11y-check.ts` (new).
- **UI:** none; CI output only.
- **Repo placement:** `packages/core/src/audit/ci.ts` (new), tests `packages/core/tests/ci.test.ts` (new)
- **Dependencies:** FNL-001
- **Acceptance:**
  - [ ] A new text pair of 4.4:1 at normal size fails CI naming the pair.
  - [ ] A pair of 4.5:1 passes at AA and is listed as failing AAA.
  - [ ] A dialog without `aria-modal` fails with the validator's message.
  - [ ] Adding a violation not in the baseline fails; removing one forces a baseline edit.
  - [ ] The report artifact exists on every run.
- **Test plan:** Unit cases for `checkWcagContrast`: 4.49 fails and 4.5 passes (normal AA), 2.99 fails and 3.0 passes (large AA and UI), 6.99 fails and 7.0 passes (AAA normal), ratio 0 or negative returns false (existing 'handles negative or zero contrast ratios gracefully', verified). New: `token_pairs_all_themes_meet_AA`, `baseline_new_violation_fails`, `baseline_stale_entry_fails`.
- **Sources:** our design
- **Baseline:** `[~]` contrast, target size and ARIA validators exist with tests (`packages/core/src/a11y/wcag.ts`, `packages/core/tests/a11y-wcag.test.ts`, verified). The token pair list, rule engine run, baseline and CI job are `[ ]`.
- **Arabic and RTL:** no direction-specific behavior.

### FNL-003 Manual audit scripts

- **Parent / sub-features:** FNL-001.
- **What it does:** Scripts walk core flows with a screen reader and keyboard.
- **Rules and edge cases:**
  1. Capture, reading, ink, review flows.
  2. Steps and expected speech.
  3. Both OS.
  4. Results table.
  5. Twice a quarter.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/audit/manual.ts` (new), tests `packages/core/tests/manual.test.ts` (new)
- **Dependencies:** FNL-001
- **Acceptance:**
  - [ ] Results recorded.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### FNL-004 User testing with assistive tech users

- **Parent / sub-features:** FNL-001.
- **What it does:** A plan for sessions with real users who rely on assistive tech.
- **Rules and edge cases:**
  1. Recruit by the owner.
  2. No payment commitments made here.
  3. Consent notes.
  4. Findings list.
  5. Follow up fixes.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/audit/users.ts` (new), tests `packages/core/tests/users.test.ts` (new)
- **Dependencies:** FNL-001
- **Acceptance:**
  - [ ] Plan documented, unverified outcome.
- **Test plan:** Process.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### FNL-005 Accessibility statement page

- **Parent / sub-features:** FNL-001.
- **What it does:** A public statement lists conformance goals, known gaps and contact.
- **Rules and edge cases:**
  1. Target WCAG 2.2 AA (proposal).
  2. Known gaps list.
  3. Contact route.
  4. Updated each release.
  5. Both languages.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/audit/statement.ts` (new), tests `packages/core/tests/statement.test.ts` (new)
- **Dependencies:** FNL-001
- **Acceptance:**
  - [ ] Gaps listed.
- **Test plan:** Content review.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### FNL-006 Defect severity and fix times

- **Parent / sub-features:** FNL-001.
- **What it does:** Severity classes with target fix times.
- **Rules and edge cases:**
  1. Blocker, major, minor.
  2. Targets proposal.
  3. Triage owner.
  4. Track in issues.
  5. Report.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/audit/severity.ts` (new), tests `packages/core/tests/severity.test.ts` (new)
- **Dependencies:** FNL-001
- **Acceptance:**
  - [ ] Classes defined.
- **Test plan:** Process.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### FNL-007 Regression guard tests

- **Parent / sub-features:** FNL-001.
- **What it does:** Regression guard tests: one named test per fixed defect, following the pattern the repo already uses in its accessibility suites.
- **Rules and edge cases:**
  1. Verified: four suites enforce accessibility today (`docs/accessibility.md` lists them): `apps/web/tests/a11y-contract.test.ts` (wiring, skip link, reduced motion, focus ring), `apps/web/tests/a11y-compliance.test.ts` (contrast math, dialog, live regions, roving tabindex, 44 px targets, fields, skip link), `apps/web/tests/design-token-contrast.test.ts` and `packages/core/tests/a11y-wcag.test.ts`.
  2. Verified pattern in the contract suite: many guards read the component source text and assert on it (for example the focus ring classes `focus-visible:ring-2`, `focus-visible:ring-(--ac-strong)`, `focus-visible:ring-offset-2`, and the rule that `transition-all` is never used); this catches class removal cheaply but not real behavior, so each regression guard pairs a source check with a rendered check.
  3. Verified guards by name: 'keeps a 44px touch target on coarse pointers in EVERY size', 'NotificationBell trigger keeps the accessible name with the count', 'Sheet close button keeps aria-label="Close" and uses IconButton', 'exercise reorder buttons keep their Move up / Move down names', 'exposes a skip link to #main-content as the first focusable element', 'gives <main> the matching programmatic-focus target', 'keeps the global CSS kill-switch for animation and transitions'.
  4. Naming rule (proposal): `regression_<issueId>_<short_defect>` in a file `apps/web/tests/a11y-regressions.test.ts`; the test comment holds the issue link and the date fixed.
  5. Every fixed accessibility defect in the tracker gets one such test before its issue closes; a pull request that closes an accessibility issue without a test fails the checklist (MNT-003).
  6. A guard is never deleted to make a build pass; pruning needs a note that the component was removed (proposal).
  7. Seed list of guards from defects found by reading, written as expected failures until fixed: `regression_tabs_missing_aria_controls`, `regression_modal_backdrop_closes_alertdialog`, `regression_permissiongate_fails_open_while_loading`, `regression_skiplink_duplicate_in_appshell`, `regression_menu_arrow_keys_missing`, `regression_toast_no_pause_on_hover`.
  8. Run: all four suites run in the normal unit test job, not only nightly.
- **Data:** Regression list `docs/accessibility-regressions.md` with `{testName, issue, fixedOn, component}` (proposal).
- **API and events:** No API.
- **UI:** No UI; CI output names the failing guard and its issue.
- **Repo placement:** `packages/core/src/audit/regression.ts` (new), tests `packages/core/tests/regression.test.ts` (new)
- **Dependencies:** FNL-002
- **Acceptance:**
  - [ ] Each of the 6 seed guards exists and is marked expected failure with its defect text.
  - [ ] When a defect is fixed its guard is switched to a normal test in the same pull request.
  - [ ] A pull request that closes an a11y issue without a `regression_` test is flagged.
  - [ ] All four suites run in the main unit job.
  - [ ] No guard is deleted without a note.
- **Test plan:** Meta tests: `regression_file_names_follow_rule`, `every_regression_has_issue_link`, `expected_failures_listed_in_doc`, `ci_runs_four_a11y_suites`. The guards themselves are the named seed list above.
- **Sources:** `apps/web/tests/a11y-compliance.test.ts`, `apps/web/tests/a11y-contract.test.ts`, `packages/core/tests/a11y-wcag.test.ts` and `docs/accessibility.md` (read).
- **Baseline:** `[~]` four accessibility suites with source and render guards exist (verified); the regression file, naming rule, seed guards and the pull request check are `[ ]`.
- **Arabic and RTL:** no direction-specific behavior.

### FNL-008 Audit reporting

- **Parent / sub-features:** FNL-001.
- **What it does:** A short report per release lists results and open items.
- **Rules and edge cases:**
  1. Counts by severity.
  2. Open items with owner.
  3. Trend.
  4. Stored.
  5. No marketing claims.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/audit/report.ts` (new), tests `packages/core/tests/report.test.ts` (new)
- **Dependencies:** FNL-001
- **Acceptance:**
  - [ ] Report produced.
- **Test plan:** Process.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
