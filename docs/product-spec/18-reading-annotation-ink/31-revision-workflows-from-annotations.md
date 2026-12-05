# 18.31 Revision workflows from annotations

**Status:** reachable - `packages/core/src/study-plan.ts` exists and the import graph reaches it; `packages/core/tests/study-plan.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover outlines, draft questions, paper marking, comparison, definitions, checklists and summaries. Core annotation is 18.3.

### TCH-001 Highlights to outline

- **Parent / sub-features:** TCH-000 revision workflows. Children TCH-002 to TCH-008.
- **What it does:** Highlights and notes of a document assemble into an outline the user can reorder and edit.
- **Rules and edge cases:**
  1. Each highlight becomes an outline item with source.
  2. Headings from the document group items.
  3. Reorder by keyboard and drag.
  4. Edits never change the highlights.
  5. The outline exports as Markdown.
  6. Rebuild keeps manual edits.
- **Data:** `outlines`, migration `076` (placeholder).
- **API and events:** event `reading.outline_built`.
- **UI:** an outline editor.
- **Repo placement:** `packages/core/src/reading/outline-build.ts` (new), tests `packages/core/tests/outline-build.test.ts` (new)
- **Dependencies:** ARV-001, BMK-003
- **Acceptance:**
  - [ ] Items with source.
  - [ ] Reorder both ways.
  - [ ] Edits keep.
  - [ ] Markdown export.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TCH-002 Question lists from highlights

- **Parent / sub-features:** TCH-001.
- **What it does:** Selected highlights can turn into draft questions with the passage as the answer.
- **Rules and edge cases:**
  1. Drafts are marked draft.
  2. The user writes the question.
  3. The passage is the answer field.
  4. No model generation is assumed.
  5. Accepted drafts feed review.
  6. Source link stays.
- **Data:** drafts.
- **API and events:** event `reading.question_drafted`.
- **UI:** a draft panel.
- **Repo placement:** `packages/core/src/reading/question-drafts.ts` (new), tests `packages/core/tests/question-drafts.test.ts` (new)
- **Dependencies:** RPI-001
- **Acceptance:**
  - [ ] Drafts marked.
  - [ ] User writes question.
  - [ ] Source link.
  - [ ] Feeds review.
- **Test plan:** unit.
- **Sources:** `packages/core/src/study-plan.ts` (verified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TCH-003 Past paper marking

- **Parent / sub-features:** TCH-001.
- **What it does:** A PDF of a past paper can be marked with ticks, crosses and scores, with a total.
- **Rules and edge cases:**
  1. Score fields are numbers on a page.
  2. Total sums fields.
  3. Stamps for tick and cross.
  4. Marked copy exports.
  5. Original unchanged.
  6. Scores sync with the exam record when linked (exams spec).
- **Data:** score fields.
- **API and events:** event `ink.score_set`.
- **UI:** a score tool.
- **Repo placement:** `packages/core/src/reading/paper-marking.ts` (new), tests `packages/core/tests/paper-marking.test.ts` (new)
- **Dependencies:** TRK-005, LYR-001
- **Acceptance:**
  - [ ] Fields sum.
  - [ ] Stamps.
  - [ ] Original unchanged.
  - [ ] Export.
- **Test plan:** unit.
- **Sources:** link to exams spec unverified.
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TCH-004 Compare two documents side by side

- **Parent / sub-features:** TCH-001.
- **What it does:** Two documents open in a split with linked scrolling as an option.
- **Rules and edge cases:**
  1. Linked scroll is off by default.
  2. Each side has its own annotations.
  3. Copy a quote across keeps the source.
  4. Small screens use tabs.
  5. Keyboard switches sides.
  6. Position is remembered.
- **Data:** view state.
- **API and events:** none.
- **UI:** a split view.
- **Repo placement:** `packages/core/src/reading/compare.ts` (new), tests `packages/core/tests/compare.test.ts` (new)
- **Dependencies:** BMK-008
- **Acceptance:**
  - [ ] Two panes.
  - [ ] Linked scroll option.
  - [ ] Quote copy keeps source.
  - [ ] Keyboard.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TCH-005 Definitions on tap

- **Parent / sub-features:** TCH-001.
- **What it does:** A tap on a glossary term shows its definition in a popover.
- **Rules and edge cases:**
  1. Terms come from CIT-004.
  2. Popover has edit and jump.
  3. Terms are underlined by text style, not color alone.
  4. Can be turned off.
  5. Works offline.
  6. Arabic terms match by fold.
- **Data:** derived.
- **API and events:** none.
- **UI:** a popover.
- **Repo placement:** `packages/core/src/reading/definitions.ts` (new), tests `packages/core/tests/definitions.test.ts` (new)
- **Dependencies:** CIT-004
- **Acceptance:**
  - [ ] Popover shows.
  - [ ] Not color alone.
  - [ ] Off option.
  - [ ] Arabic fold.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** matching uses the Arabic fold.

### TCH-006 Reading checklists per document

- **Parent / sub-features:** TCH-001.
- **What it does:** A checklist per document tracks sections read and tasks like summarize chapter.
- **Rules and edge cases:**
  1. Items link to locations.
  2. Checking is manual.
  3. Progress shows as count.
  4. Template from headings optional.
  5. Items can be reordered.
  6. Checklist syncs.
- **Data:** checklist.
- **API and events:** none.
- **UI:** a checklist panel.
- **Repo placement:** `packages/core/src/reading/doc-checklist.ts` (new), tests `packages/core/tests/doc-checklist.test.ts` (new)
- **Dependencies:** DFT-004, BMK-003
- **Acceptance:**
  - [ ] Links to locations.
  - [ ] Manual check.
  - [ ] Template option.
  - [ ] Syncs.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TCH-007 Summary pages

- **Parent / sub-features:** TCH-001.
- **What it does:** A user written summary page per document sits next to the highlights.
- **Rules and edge cases:**
  1. Free text with Markdown.
  2. Linked to the document.
  3. Shows word count.
  4. No automatic summary.
  5. Exports with notes.
  6. Version history via snapshots.
- **Data:** summary rows.
- **API and events:** none.
- **UI:** a summary tab.
- **Repo placement:** `packages/core/src/reading/summary.ts` (new), tests `packages/core/tests/summary.test.ts` (new)
- **Dependencies:** ARV-008, UND-003
- **Acceptance:**
  - [ ] Linked.
  - [ ] Count shown.
  - [ ] No auto text.
  - [ ] Exports.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TCH-008 Revision workflow evidence

- **Parent / sub-features:** TCH-001.
- **What it does:** A table lists revision workflows, state and what tests exist.
- **Rules and edge cases:**
  1. States verified, partial, open.
  2. Tests named.
  3. Updated per batch.
  4. Open steps listed.
  5. No state without evidence.
  6. In the folder index.
- **Data:** markdown.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/reading/revision-evidence.ts` (new), tests `packages/core/tests/revision-evidence.test.ts` (new)
- **Dependencies:** TCH-001
- **Acceptance:**
  - [ ] Table.
  - [ ] Tests named.
  - [ ] Updated.
  - [ ] Steps.
- **Test plan:** script.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
