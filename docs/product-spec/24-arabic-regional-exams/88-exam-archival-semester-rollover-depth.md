# 24.88 Exam archival and semester rollover depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-636+). Anchors: lifecycle ARE-017, retention ARE-472, exports ARE-476, workspaces ARE-216.

### ARE-636 Term and season containers

- **Parent / sub-features:** ARE-226.
- **What it does:** workspaces can group exams into terms (semesters, seasons): named date ranges that organize scheduling, analytics and archival.
- **Rules and edge cases:**
  1. Terms are workspace-authored with names and date ranges; the app ships no academic-calendar presets, stated.
  2. Overlapping terms are allowed and flagged with a notice, never blocked.
  3. An exam belongs to at most one term at a time; moving it logs in the audit trail (ARE-170).
  4. Term dates are organizational only; window rules still govern attempts.
  5. Term names are workspace content in any language.
- **Data:** Term rows per workspace.
- **API and events:** Workspace routes; exam routes.
- **UI:** Term manager.
- **Repo placement:** Workspaces.
- **Dependencies:** ARE-170, ARE-216, ARE-226.
- **Acceptance:**
  - [ ] Single-term membership (handler test).
  - [ ] Move logging (handler test).
- **Test plan:** Handler.
- **Sources:** Our design; no external calendar data used.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Term names render per workspace locale.

### ARE-637 End-of-term rollover

- **Parent / sub-features:** ARE-636.
- **What it does:** when a term ends, the workspace runs a rollover: exams archive per policy, rosters carry or reset, and analytics snapshot.
- **Rules and edge cases:**
  1. Rollover is teacher-initiated with a preview; nothing auto-runs on the term end date, stated.
  2. The preview lists what will archive, what carries forward and what resets.
  3. Exam archival keeps all attempt data; archived exams accept no new attempts, marked.
  4. Roster carry-forward is per member with an explicit keep-or-remove step, never bulk-assumed.
  5. The rollover writes an audit record with its full preview attached.
- **Data:** Rollover run rows.
- **API and events:** Workspace routes; exam routes.
- **UI:** Rollover wizard.
- **Repo placement:** Workspaces.
- **Dependencies:** ARE-170, ARE-289, ARE-636.
- **Acceptance:**
  - [ ] Manual initiation (unit test).
  - [ ] Preview-attached audit record (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-638 Archived exam access rules

- **Parent / sub-features:** ARE-637.
- **What it does:** archived exams stay readable to their learners (own results, own attempts) and to teachers (full records); edits are blocked.
- **Rules and edge cases:**
  1. Learner access to own results persists per ARE-472 retention; archival never removes it earlier.
  2. Teachers can unarchive within the retention window; unarchiving logs.
  3. Archived exams cannot clone directly; a copy-as-new action creates a draft with a version note.
  4. Shared links to archived exam results keep working per ARE-621 snapshot rules.
  5. The archived state shows on every surface listing the exam.
- **Data:** Archive flags with dates.
- **API and events:** Exam routes.
- **UI:** Archive markers.
- **Repo placement:** Exam library; workspaces; results.
- **Dependencies:** ARE-472, ARE-621, ARE-637.
- **Acceptance:**
  - [ ] Learner access preserved (handler test).
  - [ ] Copy-as-new versioning (unit test).
- **Test plan:** Handler; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-639 Term analytics snapshots

- **Parent / sub-features:** ARE-637.
- **What it does:** at rollover the workspace captures term analytics snapshots: distributions, completion counts, band summaries, all under suppression rules.
- **Rules and edge cases:**
  1. Snapshots store aggregates only, computed under ARE-585 suppression; no per-learner rows enter snapshots.
  2. Snapshots render on the term history surface with their capture date.
  3. Cross-term comparisons render only where both terms' snapshots exist, with suppression re-applied at render.
  4. Snapshots export with the workspace export (aggregates only, per ARE-476 scoping).
  5. The snapshot model documents that per-learner history stays in attempt records, not snapshots.
- **Data:** Snapshot rows per term.
- **API and events:** Workspace routes.
- **UI:** Term history surfaces.
- **Repo placement:** Workspaces; stats.
- **Dependencies:** ARE-462, ARE-476, ARE-585, ARE-637.
- **Acceptance:**
  - [ ] Aggregate-only content (unit test).
  - [ ] Render-time suppression (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-640 Learner transition between terms

- **Parent / sub-features:** ARE-636.
- **What it does:** learners see their term transition as a continuity surface: past terms' results stay listed, new-term enrollments appear with their sources.
- **Rules and edge cases:**
  1. The learner's exam library groups by term with the current term first.
  2. Past-term results keep their as-issued values per ARE-621.
  3. New-term enrollments state how they happened (teacher roster, self-join, carry-forward), per ARE-612 notice patterns.
  4. Learners leaving a workspace at rollover get an export prompt (ARE-476), documented.
  5. No academic standing or ranking renders on the transition surface (ARE-585).
- **Data:** Enrollment source rows.
- **API and events:** Exam routes; workspace routes.
- **UI:** Transition surface.
- **Repo placement:** Exam library; workspaces.
- **Dependencies:** ARE-476, ARE-585, ARE-621, ARE-637.
- **Acceptance:**
  - [ ] Enrollment source display (UI test).
  - [ ] Export prompt on leave (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-641 Workspace term templates

- **Parent / sub-features:** ARE-636.
- **What it does:** workspaces can save their term structure as a template for next year: names and durations, never dates, carried forward.
- **Rules and edge cases:**
  1. Templates carry names and relative durations; dates re-author each year, stated.
  2. Templates are workspace content; they never ship between workspaces except through package export as `[unverified]` content.
  3. Applying a template creates draft terms for review, never live terms directly.
  4. The template list shows last-applied dates.
  5. The model documents that academic calendars differ and the app does not prescribe them.
- **Data:** Term template rows.
- **API and events:** Workspace routes.
- **UI:** Template surfaces.
- **Repo placement:** Workspaces.
- **Dependencies:** ARE-636, ARE-637.
- **Acceptance:**
  - [ ] Draft-only application (handler test).
  - [ ] No date carry-over (unit test).
- **Test plan:** Handler; unit.
- **Sources:** Our design; no external calendar data used.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Template names render per workspace locale.
