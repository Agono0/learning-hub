# 24.120 Exam results improvement plan notes depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-828+). Anchors: results ARE-592, feedback ARE-343, teacher board ARE-585, family sharing ARE-694.

### ARE-828 Improvement note scope

- **Parent / sub-features:** ARE-592.
- **What it does:** after grading, the teacher can attach a short improvement note to a learner's exam result: what to practice next, in the teacher's words.
- **Rules and edge cases:**
  1. One note per learner per exam; the note is plain text with a documented length cap.
  2. The note attaches to the result, not the attempt; regrades keep the note unless the teacher edits it (ARE-466 rules).
  3. Notes are optional; results never block on a note, stated.
  4. The note shows the teacher's display name and its last edit time, tested.
  5. Notes are workspace-scoped and follow workspace data rules, documented.
- **Data:** Note rows per result.
- **API and events:** Exam routes.
- **UI:** Note editor.
- **Repo placement:** Teacher board; results.
- **Dependencies:** ARE-466, ARE-592.
- **Acceptance:**
  - [ ] One-per-result (unit test).
  - [ ] Attribution display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Note editor handles Arabic input (FRM rules); attribution localizes.

### ARE-829 Learner-facing display

- **Parent / sub-features:** ARE-828.
- **What it does:** the learner sees the improvement note on their result view, clearly attributed, separate from scores.
- **Rules and edge cases:**
  1. The note renders in its own section on the result view, below scores, tested.
  2. The section header makes the authorship clear (the teacher's name), tested.
  3. Notes render fully, never truncated, with RTL support, tested.
  4. The learner can copy the note text; no reply channel exists in this block, documented.
  5. Notes appear in the transcript export only as an appendix section per the export rules (ARE-811), documented.
- **Data:** Note rows.
- **API and events:** Exam routes.
- **UI:** Result view.
- **Repo placement:** Results.
- **Dependencies:** ARE-811, ARE-828.
- **Acceptance:**
  - [ ] Section rendering (UI test).
  - [ ] Attribution header (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Notes render RTL-correct; section header localizes.

### ARE-830 Note editing and history

- **Parent / sub-features:** ARE-828.
- **What it does:** teachers edit notes after publishing; the learner sees the current version, and the workspace keeps an internal edit history.
- **Rules and edge cases:**
  1. Edits save explicitly; the learner's view updates on next render, tested.
  2. Edit history (previous versions with times) is visible to workspace editors only, enforced.
  3. History keeps a documented number of versions; older ones drop, documented.
  4. Deleting a note asks for confirmation and records the deletion in the history, tested.
  5. Learners never see that an edit happened beyond the current text and its edit time, documented.
- **Data:** Note rows with version history.
- **API and events:** Exam routes.
- **UI:** Note editor; history view.
- **Repo placement:** Teacher board.
- **Dependencies:** ARE-828.
- **Acceptance:**
  - [ ] History visibility (unit test).
  - [ ] Deletion recording (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** History labels localize; timestamps follow locale formats.

### ARE-831 Notes in family sharing

- **Parent / sub-features:** ARE-828.
- **What it does:** improvement notes flow into family sharing only when the share scope includes teacher notes; the default excludes them.
- **Rules and edge cases:**
  1. Family shares (ARE-694) include improvement notes only under an explicit share-scope option, default off, tested.
  2. The share preview shows whether notes are included before the teacher confirms, tested.
  3. Shared notes render as snapshots; later edits never update a sent share, enforced.
  4. The learner's own view (ARE-829) is unaffected by share scope, documented.
  5. The docs state the default and why notes need explicit inclusion.
- **Data:** Share scope rows.
- **API and events:** Exam routes.
- **UI:** Share flow.
- **Repo placement:** Family sharing; results.
- **Dependencies:** ARE-694, ARE-828, ARE-829.
- **Acceptance:**
  - [ ] Default exclusion (unit test).
  - [ ] Snapshot immutability (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Share scope labels localize.

### ARE-832 Note prompts and templates

- **Parent / sub-features:** ARE-828.
- **What it does:** the editor offers writing prompts (strength, gap, next step) as placeholders, never auto-text; the teacher writes every word.
- **Rules and edge cases:**
  1. Placeholder prompts suggest a structure (what went well, what to practice, next step); they are guidance, not fill-in text, tested.
  2. No generated or suggested sentences appear; the block forbids auto-text, enforced.
  3. Prompts localize and can be switched off in workspace settings, tested.
  4. The docs state notes are the teacher's professional words; nothing is written by the app.
  5. Copy review checks the prompt wording each release.
- **Data:** Prompt strings (bundled).
- **API and events:** None.
- **UI:** Editor placeholders.
- **Repo placement:** Teacher board; workspace settings.
- **Dependencies:** ARE-828.
- **Acceptance:**
  - [ ] No auto-text (code review check).
  - [ ] Prompt toggle (UI test).
- **Test plan:** Code review; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Prompts localize in native-quality Arabic.

### ARE-833 Notes lifecycle with archives

- **Parent / sub-features:** ARE-828.
- **What it does:** notes follow their result into archives and exports; deleting a workspace deletes notes with its data.
- **Rules and edge cases:**
  1. Archived exams keep their notes readable in the archive view per the archive retention rules, tested.
  2. Workspace deletion removes notes with the rest of the workspace data, documented.
  3. Learner data export includes notes addressed to that learner (the learner data export rules), tested.
  4. Notes count negligibly in storage displays, documented.
  5. Retention after a learner leaves the workspace follows the workspace's data-retention rules, documented.
- **Data:** Note rows.
- **API and events:** Exam routes.
- **UI:** Archive view.
- **Repo placement:** Archives; exports.
- **Dependencies:** ARE-828, and the learner data export rules.
- **Acceptance:**
  - [ ] Archive readability (UI test).
  - [ ] Export inclusion (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Archive labels localize.
