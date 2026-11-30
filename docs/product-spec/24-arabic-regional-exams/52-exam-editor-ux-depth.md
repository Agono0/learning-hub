# 24.52 Exam editor UX depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-419+). Anchors: exam editor ARE-190, question types ARE-353 block, editor preferences EDP block, rubric builder ARE-360.

### ARE-419 Editor outline and question list

- **Parent / sub-features:** ARE-190.
- **What it does:** the editor shows a persistent outline: sections, questions, marks per item, with drag reorder and keyboard reorder.
- **Rules and edge cases:**
  1. The outline shows per-question state: complete, missing answer, missing alt text (ARE-326).
  2. Reorder reflects immediately in the preview and renumbers cleanly.
  3. The outline filters by state so incomplete questions list in one view.
  4. Keyboard reorder follows ARE-324 rules.
  5. The outline collapses per section and remembers state.
- **Data:** Computed from exam rows.
- **API and events:** Exam routes.
- **UI:** Editor outline.
- **Repo placement:** Exam editor.
- **Dependencies:** ARE-190, ARE-324, ARE-326.
- **Acceptance:**
  - [ ] State flags accurate (unit test).
  - [ ] Keyboard reorder works (CI test).
- **Test plan:** Unit; CI.
- **Sources:** Repo code (exam-sim verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Outline mirrors RTL.

### ARE-420 Marks accounting bar

- **Parent / sub-features:** ARE-419.
- **What it does:** a persistent bar shows total marks, per-section marks, and the target total the teacher set.
- **Rules and edge cases:**
  1. The bar flags over and under target with the difference.
  2. Mark edits update the bar live.
  3. Publish (ARE-341 checks) warns when total differs from target; it never blocks.
  4. The bar respects the ARE-360 rubric totals for manual questions.
  5. Numbers localize (FMT block).
- **Data:** Computed from exam rows.
- **API and events:** Exam routes.
- **UI:** Marks bar.
- **Repo placement:** Exam editor.
- **Dependencies:** ARE-341, ARE-360, ARE-419, FMT-001.
- **Acceptance:**
  - [ ] Live totals correct (unit test).
  - [ ] Publish warning, not block (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Numbers localize.

### ARE-421 Question duplication and variation

- **Parent / sub-features:** ARE-419.
- **What it does:** duplicating a question copies content and settings; the copy marks as a variant until edited.
- **Rules and edge cases:**
  1. The variant marker clears on any content edit.
  2. Duplicate detection (DTA-003 normalization) warns when the copy stays identical at publish time.
  3. Bank questions (ARE-375) duplicate as bank-linked or local, author's choice.
  4. Media references copy as references, never duplicating files.
  5. The action sits in the question menu and the outline.
- **Data:** Question rows with variant flag.
- **API and events:** Exam routes.
- **UI:** Duplicate action; marker.
- **Repo placement:** Exam editor.
- **Dependencies:** ARE-375, ARE-419, DTA-003.
- **Acceptance:**
  - [ ] Marker clears on edit (unit test).
  - [ ] No file duplication (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-422 Editor autosave and collaboration state

- **Parent / sub-features:** ARE-419.
- **What it does:** the editor autosaves drafts per question and shows when another workspace teacher edits the same exam.
- **Rules and edge cases:**
  1. Autosave cadence matches the editor preferences (EDP-005).
  2. Concurrent editing shows the other editor's presence with their alias, per section.
  3. Conflicts resolve per question, last-writer-wins with the loser offered a copy (ARE-402 component reused).
  4. The draft recovers after crash with the EDP-005 recovery flow.
  5. Presence works only online; offline editing states its conflict risk.
- **Data:** Draft rows; presence rows.
- **API and events:** Exam routes; sync engine.
- **UI:** Presence indicators.
- **Repo placement:** Exam editor.
- **Dependencies:** ARE-402, EDP-005, SYN-001.
- **Acceptance:**
  - [ ] Conflict offers copy to loser (handler test).
  - [ ] Offline risk stated (UI test).
- **Test plan:** Handler; UI.
- **Sources:** Repo code (crypto-sync verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-423 Preview as learner

- **Parent / sub-features:** ARE-419.
- **What it does:** the editor previews any question exactly as learners see it, including shuffled options, timers and accessibility states.
- **Rules and edge cases:**
  1. The preview applies the ARE-348 shuffle with a re-shuffle action.
  2. Preview modes include screen-reader outline view and high-contrast (ARE-323).
  3. Preview answers never record anywhere.
  4. The preview matches the live render pixel-for-pixel by using the same component.
  5. Both locales preview from the editor.
- **Data:** None.
- **API and events:** Local rendering.
- **UI:** Preview mode.
- **Repo placement:** Exam editor.
- **Dependencies:** ARE-323, ARE-348, ARE-419.
- **Acceptance:**
  - [ ] Same component used (code review).
  - [ ] Preview records nothing (unit test).
- **Test plan:** Manual; unit.
- **Sources:** Repo code (exam-sim verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Both locales preview.

### ARE-424 Question-level settings inheritance

- **Parent / sub-features:** ARE-419.
- **What it does:** per-question settings (scoring mode, tolerance, time suggestions) inherit from exam defaults and mark when overridden.
- **Rules and edge cases:**
  1. Overridden settings show a marker with a reset-to-default action.
  2. Changing an exam default lists overridden questions that will not change.
  3. The inheritance chain shows in the question settings panel.
  4. Defaults live at exam and section level; section wins over exam.
  5. The panel explains inheritance in one line.
- **Data:** Override flags per question.
- **API and events:** Exam routes.
- **UI:** Settings panel.
- **Repo placement:** Exam editor.
- **Dependencies:** ARE-353, ARE-355, ARE-419.
- **Acceptance:**
  - [ ] Override marker correct (unit test).
  - [ ] Default change lists unaffected overrides (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-425 Editor performance with large exams

- **Parent / sub-features:** ARE-419.
- **What it does:** editors handle 500-question exams (`proposal` scale target) with virtualized lists and lazy question loading.
- **Rules and edge cases:**
  1. The outline renders all entries virtualized; question bodies load on selection.
  2. Bulk operations (ARE-376 import, reorder) show progress and stay cancellable.
  3. The performance budget (DSH-005 pattern) applies to editor interactions: selection under 100ms on the reference device.
  4. A large-exam fixture runs in CI.
  5. Memory behavior follows STR-003 shedding rules.
- **Data:** None beyond exam rows.
- **API and events:** Local rendering.
- **UI:** Editor.
- **Repo placement:** Exam editor.
- **Dependencies:** ARE-376, ARE-419, DSH-005, STR-003.
- **Acceptance:**
  - [ ] Selection under budget on fixture (CI test).
  - [ ] Bulk op cancellable (UI test).
- **Test plan:** CI; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Applies in both directions.
