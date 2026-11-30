# 24.98 Exam question explanation authoring depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-696+). Anchors: editor ARE-419, feedback ARE-174, localization ARE-485, media ARE-678.

### ARE-696 Explanation model per question

- **Parent / sub-features:** ARE-419.
- **What it does:** each question can carry an explanation (why the key is right, why distractors are wrong) shown after grading per the exam's feedback policy.
- **Rules and edge cases:**
  1. Explanations are per question version; edits version with the question (ARE-378).
  2. The explanation has two parts: rationale (why the key holds) and distractor notes (per option, optional); both document their rendering.
  3. Explanations carry language tags (ARE-480) and support media per ARE-678 rules with the same alt-text enforcement.
  4. The editor flags questions without explanations where the exam policy requires them; the flag informs, the exam can still publish with a stated gap.
  5. Release timing follows ARE-174; explanations never show during attempts, enforced.
- **Data:** Explanation rows per question version.
- **API and events:** Exam routes.
- **UI:** Explanation editor.
- **Repo placement:** Exam editor; results.
- **Dependencies:** ARE-174, ARE-378, ARE-419, ARE-678.
- **Acceptance:**
  - [ ] During-attempt suppression (handler test).
  - [ ] Version coupling (unit test).
- **Test plan:** Handler; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Explanations render RTL with correct mixed-content behavior (ARE-033).

### ARE-697 Explanation quality checklist

- **Parent / sub-features:** ARE-696.
- **What it does:** the editor offers an explanation quality checklist: states the rule, addresses the top distractor, cites the source where the workspace requires it.
- **Rules and edge cases:**
  1. The checklist is authoring help; items check manually or stay unchecked, never auto-verified, stated.
  2. Checklist state stores per question as authoring metadata, never shown to learners.
  3. Workspaces can require citation fields; the field is free text with format guidance, not verified links, stated.
  4. The checklist renders in the editor's locale.
  5. Quality flags roll up to the exam's readiness summary (ARE-419).
- **Data:** Checklist state rows.
- **API and events:** Exam routes.
- **UI:** Checklist panel.
- **Repo placement:** Exam editor.
- **Dependencies:** ARE-419, ARE-696, HLP-003.
- **Acceptance:**
  - [ ] No auto-verification (code review check).
  - [ ] Rollup accuracy (unit test).
- **Test plan:** Code review; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Checklist content localizes.

### ARE-698 Learner explanation view

- **Parent / sub-features:** ARE-696.
- **What it does:** learners see explanations on the review surface with their own answer context: what they chose, what was right, and the rationale.
- **Rules and edge cases:**
  1. The view groups by question with the learner's answer marked factually (no judgment styling).
  2. Distractor notes render for the option the learner chose first, with others expandable.
  3. The view links the related library content where the author attached references (ARE-419 links).
  4. The view meets accessibility reading rules (ARE-242): order, headings, described media.
  5. Explanations include in the learner's own export (ARE-476).
- **Data:** None beyond explanation rows.
- **API and events:** Exam routes.
- **UI:** Review surface.
- **Repo placement:** Results.
- **Dependencies:** ARE-242, ARE-476, ARE-696.
- **Acceptance:**
  - [ ] Chosen-first rendering (UI test).
  - [ ] Export inclusion (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Both locales ship.

### ARE-699 Explanation usefulness feedback

- **Parent / sub-features:** ARE-696.
- **What it does:** learners can mark an explanation as helpful or unclear; marks aggregate anonymously for the author under suppression rules.
- **Rules and edge cases:**
  1. Marks are one per learner per question, changeable until the feedback window closes (documented).
  2. Aggregates render to the author as counts with the sample size, suppressed under ARE-585 thresholds.
  3. No per-learner marks are ever visible to the author, enforced.
  4. Unclear marks can carry an optional free-text note; notes aggregate as a word list, never verbatim quotes, stated.
  5. Marks never affect grades or the learner's records.
- **Data:** Aggregate mark counters.
- **API and events:** Exam routes.
- **UI:** Feedback controls.
- **Repo placement:** Results; workspaces.
- **Dependencies:** ARE-585, ARE-696, ARE-698.
- **Acceptance:**
  - [ ] Anonymous aggregation (handler test).
  - [ ] No verbatim leak (unit test).
- **Test plan:** Handler; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-700 Explanation reuse in study decks

- **Parent / sub-features:** ARE-696.
- **What it does:** authors can push an explanation into a study deck as a card; the card references the question with a version note.
- **Rules and edge cases:**
  1. The push creates a card with the explanation content and a source reference; the reference carries the question version.
  2. When the question version changes, the card marks as based-on-older-version; it never auto-updates, stated.
  3. Cards created this way are ordinary library cards (editable, schedulable per FSRS).
  4. The action is available to the question author and workspace roles with edit rights (ARE-289).
  5. Learners cannot push explanations themselves; they can copy text per platform rules, documented.
- **Data:** Card rows with source refs.
- **API and events:** Exam routes; library routes.
- **UI:** Push action.
- **Repo placement:** Exam editor; library.
- **Dependencies:** ARE-289, ARE-419, ARE-696.
- **Acceptance:**
  - [ ] Version-note marking (unit test).
  - [ ] No auto-update (code review check).
- **Test plan:** Unit; code review.
- **Sources:** Our design; fsrs.ts anchor for scheduling.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Cards keep the explanation language tag.

### ARE-701 Explanation translation workflow

- **Parent / sub-features:** ARE-696.
- **What it does:** bilingual exams (ARE-481) track explanation translation per language; the readiness summary shows explanation coverage per language.
- **Rules and edge cases:**
  1. Coverage counts explanations per language against the exam's language set.
  2. Untranslated explanations fall back per ARE-482 rules with the fallback marker.
  3. The translation surface lists questions missing explanations per language.
  4. Machine translation, where the workspace uses it externally, imports as author content with no special marking; the docs state the author owns accuracy.
  5. Coverage exports with the exam's readiness report.
- **Data:** Coverage rows per exam per language.
- **API and events:** Exam routes.
- **UI:** Translation coverage surface.
- **Repo placement:** Exam editor.
- **Dependencies:** ARE-480, ARE-481, ARE-482, ARE-696.
- **Acceptance:**
  - [ ] Coverage accuracy (unit test).
  - [ ] Fallback marking (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic coverage tracks like any language.
