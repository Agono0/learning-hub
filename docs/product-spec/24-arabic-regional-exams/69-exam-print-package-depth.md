# 24.69 Exam print package depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-522+). Anchors: export ARE-370, offline classroom ARE-207, blueprints ARE-462, media ARE-445. Printing internals are the PRT lane; this file covers package composition.

### ARE-522 Print package composition

- **Parent / sub-features:** ARE-370.
- **What it does:** an exam exports as a print package: question paper, answer sheet and teacher key as separate documents with matching version stamps.
- **Rules and edge cases:**
  1. Each document carries the exam name, version and a package id tying the set together.
  2. The package states the intended use (paper administration) and its limits (no timing enforcement, no media playback).
  3. Questions with media list their media needs on the teacher key with alternatives (read-aloud script for audio).
  4. The package generates offline from local data.
  5. Package contents list before generation with per-document page estimates.
- **Data:** Generated package files.
- **API and events:** Exam routes; export paths.
- **UI:** Package flow.
- **Repo placement:** Exam editor; workspaces.
- **Dependencies:** ARE-370, ARE-444, ARE-445.
- **Acceptance:**
  - [ ] Version stamps match (unit test).
  - [ ] Media alternatives present (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Documents render RTL where the exam is Arabic (ARE-480 tags).

### ARE-523 Paper answer sheet design

- **Parent / sub-features:** ARE-522.
- **What it does:** answer sheets match the exam's question types with clear marking areas and a learner identity block.
- **Rules and edge cases:**
  1. The identity block collects only what the teacher configures, listed in the package settings.
  2. Marking areas size for hand marking; the design notes state the assumptions.
  3. Sheet layout follows the question order exactly; mismatch fails generation with the cause.
  4. RTL sheets mirror layout correctly for Arabic exams.
  5. Blank-page policies (intentionally blank notes) are stated on the sheets.
- **Data:** Sheet layout config.
- **API and events:** Export paths.
- **UI:** Sheet preview.
- **Repo placement:** Exam editor.
- **Dependencies:** ARE-480, ARE-522, RTL-002.
- **Acceptance:**
  - [ ] Order match (unit test).
  - [ ] RTL layout correct (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic sheets render right-bound correctly.

### ARE-524 Paper-to-digital result entry

- **Parent / sub-features:** ARE-522.
- **What it does:** after paper administration, teachers enter scores per learner into the exam's results so records unify.
- **Rules and edge cases:**
  1. Entry supports per-question or total-only modes, stated per exam.
  2. Entered attempts mark as paper-sourced with the entry date and entrant.
  3. The flow states paper attempts lack timing and evidence data (ARE-468).
  4. Learners see paper-sourced results in their history with the source marked.
  5. Bulk entry supports a grid per class with validation (ranges, required fields).
- **Data:** Paper attempt rows.
- **API and events:** Exam routes.
- **UI:** Result entry grid.
- **Repo placement:** Workspaces; results.
- **Dependencies:** ARE-187, ARE-468, ARE-522.
- **Acceptance:**
  - [ ] Source marking (handler test).
  - [ ] Grid validation (unit test).
- **Test plan:** Handler; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-525 Print package versions and reprints

- **Parent / sub-features:** ARE-522.
- **What it does:** re-generating after question fixes versions the package; the flow states which version any printed set should be.
- **Rules and edge cases:**
  1. The package id increments per generation; the change list shows what changed.
  2. The flow warns when a reprint differs from a previously generated package.
  3. Old packages remain listed with their generation dates.
  4. The teacher key always regenerates with its question paper, never alone, stated.
  5. Version history exports with the workspace export.
- **Data:** Package version rows.
- **API and events:** Export paths.
- **UI:** Package versions.
- **Repo placement:** Exam editor.
- **Dependencies:** ARE-501, ARE-522.
- **Acceptance:**
  - [ ] Version increment (unit test).
  - [ ] Change list accurate (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-526 Integrity notes for paper administration

- **Parent / sub-features:** ARE-522.
- **What it does:** the package states paper-specific integrity guidance: distribution control, collection accounting and the app's non-role.
- **Rules and edge cases:**
  1. The notes say plainly the app cannot enforce paper-exam integrity.
  2. Guidance lists as numbered check items the teacher can print.
  3. The notes avoid legal claims; wording reviewed.
  4. The notes exist in both locales.
  5. Proctoring features (ARE-347) state they do not apply to paper packages.
- **Data:** None.
- **API and events:** None.
- **UI:** Integrity notes.
- **Repo placement:** Exam editor; docs.
- **Dependencies:** ARE-347, ARE-522.
- **Acceptance:**
  - [ ] Non-role statement present (copy review).
  - [ ] Both locales (UI test).
- **Test plan:** Copy review; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Both locales ship.

### ARE-527 Accessibility of print packages

- **Parent / sub-features:** ARE-522.
- **What it does:** packages offer a large-print variant per exam and state that screen-reader users should use the digital exam instead.
- **Rules and edge cases:**
  1. The large-print variant reflows to larger type with page-count honesty.
  2. The digital-alternative statement links the accessibility settings (ARE-242).
  3. Contrast in generated documents meets the token contrast rules (verified assertAA).
  4. The variant generates from the same content; no re-authoring.
  5. The package lists which accessibility needs it cannot serve, stated plainly.
- **Data:** Variant files.
- **API and events:** Export paths.
- **UI:** Variant option.
- **Repo placement:** Exam editor.
- **Dependencies:** ARE-242, ARE-522.
- **Acceptance:**
  - [ ] Variant generation (unit test).
  - [ ] Contrast pass (unit test via tokens).
- **Test plan:** Unit.
- **Sources:** Repo code (design tokens verified); our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic large-print reflows correctly.
