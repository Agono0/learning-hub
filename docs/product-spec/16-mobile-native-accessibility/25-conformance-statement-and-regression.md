# 16.25 Conformance statement and regression

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover the accessibility statement, CI checks, test matrix, feedback and review ownership. Core accessibility is 16.1.

### AXR-001 Accessibility conformance statement
- **Parent / sub-features:** AXR-000 conformance. Children AXR-002 to AXR-008.
- **What it does:** A public page states which accessibility checks were run, on which versions, and what is known to fail.
- **Rules and edge cases:**
  1. The page lists only checks that were actually run.
  2. Known failures are listed with a plain workaround.
  3. It names the target level as a goal, not a claim of conformance.
  4. It is updated with each release record.
  5. It has a contact route for accessibility problems.
  6. It is itself accessible and available in Arabic and English.
- **Data:** static page generated from release records.
- **API and events:** none.
- **UI:** a statement page.
- **Repo placement:** `packages/core/src/a11y/statement.ts` (new), tests `packages/core/tests/statement.test.ts` (new)
- **Dependencies:** ['MAG-008']
- **Acceptance:**
  - [ ] Only run checks are listed.
  - [ ] Failures have workarounds.
  - [ ] Goal is not claimed as met.
  - [ ] Both languages.
- **Test plan:** content review.
- **Sources:** WCAG levels as a target (unverified, not fetched).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** the Arabic page is hand written.

### AXR-002 Automated accessibility tests in CI
- **Parent / sub-features:** AXR-001.
- **What it does:** A CI job runs automated checks on key routes and fails the job on new serious findings.
- **Rules and edge cases:**
  1. The tool choice is open and must be free (unverified).
  2. Ten key routes are checked.
  3. A baseline file lists known findings; new ones fail.
  4. The baseline shrinks over time.
  5. Results are attached as a text report.
  6. Automated checks are never described as full coverage.
- **Data:** report files.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/a11y/ci.ts` (new), tests `packages/core/tests/ci.test.ts` (new)
- **Dependencies:** ['TST-001']
- **Acceptance:**
  - [ ] Ten routes checked.
  - [ ] New findings fail.
  - [ ] Baseline exists.
  - [ ] No coverage claim.
- **Test plan:** CI dry run.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### AXR-003 Screen reader test matrix
- **Parent / sub-features:** AXR-001.
- **What it does:** A matrix lists each platform with its screen reader and the flows tested by hand.
- **Rules and edge cases:**
  1. Matrix rows: iOS, Android, Windows, macOS, web (proposal).
  2. Flows: sign in, capture, read, review, settings.
  3. Each cell has pass, fail or not run.
  4. Not run is the default.
  5. Results carry date and app version.
  6. Failures open issues with the row id.
- **Data:** markdown.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/a11y/matrix.ts` (new), tests `packages/core/tests/matrix.test.ts` (new)
- **Dependencies:** ['AXR-001']
- **Acceptance:**
  - [ ] Matrix covers five platforms.
  - [ ] Default is not run.
  - [ ] Dates recorded.
  - [ ] Failures link issues.
- **Test plan:** manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### AXR-004 User feedback route for accessibility
- **Parent / sub-features:** AXR-001.
- **What it does:** A feedback form and email route lets users report barriers, with no account needed.
- **Rules and edge cases:**
  1. The form works without sign in.
  2. It asks for the screen and what happened, not for personal data.
  3. Replies are expected within 5 working days (proposal).
  4. Reports are tagged and counted.
  5. The form is keyboard and screen reader usable.
  6. No tracking scripts load.
- **Data:** `a11y_reports`, migration `070` (placeholder).
- **API and events:** `POST /api/a11y/report`.
- **UI:** a feedback form.
- **Repo placement:** `packages/core/src/a11y/feedback.ts` (new), tests `packages/core/tests/feedback.test.ts` (new)
- **Dependencies:** ['AXR-001']
- **Acceptance:**
  - [ ] No sign in needed.
  - [ ] Minimal data.
  - [ ] Tags and counts.
  - [ ] Accessible form.
- **Test plan:** handler test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### AXR-005 Accessible authoring rules for content
- **Parent / sub-features:** AXR-001.
- **What it does:** Content authors follow rules: alt text, headings, link names and plain language.
- **Rules and edge cases:**
  1. Every image has alt text or a decorative mark.
  2. Link text names the target.
  3. Reading level target is stated per surface (proposal).
  4. Abbreviations are expanded once.
  5. Lists and tables use real structure.
  6. A lint checks markdown content.
- **Data:** rules file.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/a11y/authoring.ts` (new), tests `packages/core/tests/authoring.test.ts` (new)
- **Dependencies:** ['VCT-006']
- **Acceptance:**
  - [ ] Alt text rule enforced.
  - [ ] Link names checked.
  - [ ] Lint exists.
  - [ ] Rules published.
- **Test plan:** lint test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### AXR-006 Color independence audit
- **Parent / sub-features:** AXR-001.
- **What it does:** A list of every place that uses color to carry meaning, each with a text or shape twin.
- **Rules and edge cases:**
  1. The list is generated from tokens where possible.
  2. Status chips carry words.
  3. Charts carry patterns.
  4. Ink colors carry names.
  5. Highlight colors carry labels (ARV-002).
  6. The audit is rerun each release.
- **Data:** report.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/a11y/color.ts` (new), tests `packages/core/tests/color.test.ts` (new)
- **Dependencies:** ['MAG-005']
- **Acceptance:**
  - [ ] List exists.
  - [ ] Twins found for each.
  - [ ] Rerun per release.
  - [ ] Generated where possible.
- **Test plan:** audit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### AXR-007 Language and locale accessibility
- **Parent / sub-features:** AXR-001.
- **What it does:** Language is set on every page and on mixed language spans so screen readers pronounce correctly.
- **Rules and edge cases:**
  1. The html lang follows the user language.
  2. Arabic and English spans inside a page carry their own lang.
  3. Numbers follow a locale setting with Latin and Arabic Indic digits as an option.
  4. Dates are read out in words by label.
  5. Direction is set per block, not per page only.
  6. A test checks lang on ten routes.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/a11y/lang.ts` (new), tests `packages/core/tests/lang.test.ts` (new)
- **Dependencies:** ['VCT-006']
- **Acceptance:**
  - [ ] Lang set on all pages.
  - [ ] Spans carry lang.
  - [ ] Digit option exists.
  - [ ] Test passes.
- **Test plan:** test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** this entry is Arabic specific in substance; Arabic Indic digits are an option, not the default.

### AXR-008 Accessibility ownership and review
- **Parent / sub-features:** AXR-001.
- **What it does:** Each feature entry names an accessibility reviewer role and a review date before it ships.
- **Rules and edge cases:**
  1. The role is a role, not a person, in the spec.
  2. A review checklist is attached to the release record.
  3. A feature cannot be marked shipped without it.
  4. Reviews are recorded honestly.
  5. Findings link to AXR-004 reports.
  6. The checklist is short, ten items.
- **Data:** records.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/a11y/review.ts` (new), tests `packages/core/tests/review.test.ts` (new)
- **Dependencies:** ['AXR-001']
- **Acceptance:**
  - [ ] Role named.
  - [ ] Checklist of ten.
  - [ ] Gate on shipped.
  - [ ] Honest records.
- **Test plan:** process dry run.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
