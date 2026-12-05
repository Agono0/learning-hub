# 24.55 Exam collaboration depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-438+). Anchors: co-teachers ARE-367, comments ARE-274, question bank ARE-375, versioning ARE-378.

### ARE-438 Co-authoring workflow

- **Parent / sub-features:** ARE-367.
- **What it does:** co-teachers divide exam authoring by section assignment; the outline (ARE-419) shows assignees per section.
- **Rules and edge cases:**
  1. Assignment is informational; any co-teacher can edit any section, with presence shown (ARE-422).
  2. The outline filters by assignee.
  3. Assignment changes notify the assignee (NCH-005 rules).
  4. The owner reassigns freely; members never see assignments.
  5. The board (ARE-216) shows per-assignee completion counts.
- **Data:** Assignment rows per section.
- **API and events:** Exam routes; workspace routes.
- **UI:** Assignee markers.
- **Repo placement:** Exam editor; workspaces.
- **Dependencies:** ARE-216, ARE-367, ARE-419, ARE-422, NCH-005.
- **Acceptance:**
  - [ ] Filter by assignee works (UI test).
  - [ ] Notification on assignment (handler test).
- **Test plan:** UI; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-439 Review-before-publish flow

- **Parent / sub-features:** ARE-438.
- **What it does:** an exam can require a second teacher's review before publishing; the reviewer sees a diff-oriented review screen.
- **Rules and edge cases:**
  1. The requirement is a workspace setting per exam.
  2. The review screen lists changes since last publish with question-level diffs (ARE-401 component).
  3. The reviewer approves with a note or returns with comments per question (ARE-274 pattern).
  4. The audit trail (ARE-170) records reviews.
  5. Self-review by the sole teacher always remains possible, marked as such.
- **Data:** Review rows per exam version.
- **API and events:** Exam routes.
- **UI:** Review screen.
- **Repo placement:** Exam editor; workspaces.
- **Dependencies:** ARE-170, ARE-274, ARE-378, ARE-401, ARE-438.
- **Acceptance:**
  - [ ] Publish blocked pending required review (handler test).
  - [ ] Review logged (handler test).
- **Test plan:** Handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-440 Shared rubric library

- **Parent / sub-features:** ARE-360.
- **What it does:** workspace rubrics share through the bank (ARE-375) with usage counts and per-rubric notes.
- **Rules and edge cases:**
  1. Rubric edits fork for in-use instances (ARE-177 rules); the library shows which exams use which version.
  2. Importing a rubric from the library copies it; it never links live.
  3. The library searches and tags (SRH, TAG blocks).
  4. Deleting a library rubric never touches in-use forks.
  5. The library exports with the workspace export (ARE-370).
- **Data:** Rubric library rows.
- **API and events:** Grading routes; workspace routes.
- **UI:** Rubric library.
- **Repo placement:** Workspaces; exam editor.
- **Dependencies:** ARE-177, ARE-360, ARE-370, ARE-375, SRH-001, TAG-001.
- **Acceptance:**
  - [ ] Fork independence (unit test).
  - [ ] Library in workspace export (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-441 Cross-workspace exam marketplace, honest scope

- **Parent / sub-features:** ARE-340.
- **What it does:** teachers publish exams to channels other teachers join; the feature stays a plain channel mechanism with no ratings economy.
- **Rules and edge cases:**
  1. No star ratings or public reviews exist; quality signals are the listing checks (ARE-341) and member counts only.
  2. The publisher states the exam's intended level and region honestly in fixed fields.
  3. Teachers importing a channel exam fork it (ARE-379 rules) and own their copy.
  4. Attribution shows the publisher's chosen name (PFL-001) on the listing.
  5. The marketplace copy states it is a sharing tool, not a store; nothing paid exists anywhere.
- **Data:** Channel listing rows.
- **API and events:** Share routes.
- **UI:** Marketplace browsing.
- **Repo placement:** Share area; workspaces.
- **Dependencies:** ARE-340, ARE-341, ARE-379, PFL-001.
- **Acceptance:**
  - [ ] No rating UI exists (UI test).
  - [ ] Fork ownership correct (handler test).
- **Test plan:** UI; handler.
- **Sources:** Our design; nothing paid per product rules.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-442 Collaboration audit view

- **Parent / sub-features:** ARE-438.
- **What it does:** per exam, an audit view lists who changed what and when, drawn from version history and the audit trail.
- **Rules and edge cases:**
  1. The view groups by version (ARE-378) with per-question change lists.
  2. Entries name authors by their workspace display names.
  3. The view exports as text for records (ARE-370 rules).
  4. Members never see this view; it is teacher-scope (ARE-289).
  5. The view renders offline from synced data.
- **Data:** Computed from version and trail rows.
- **API and events:** Exam routes.
- **UI:** Audit view.
- **Repo placement:** Exam editor; workspaces.
- **Dependencies:** ARE-170, ARE-289, ARE-370, ARE-378, ARE-438.
- **Acceptance:**
  - [ ] Changes listed per version (unit test).
  - [ ] Teacher-scope enforced (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-443 Teacher handoff on ownership transfer

- **Parent / sub-features:** ARE-367.
- **What it does:** transferring ownership runs a checklist: pending grades, unpublished drafts, active shares, each resolved or explicitly carried over.
- **Rules and edge cases:**
  1. The checklist states what happens to each item class after transfer.
  2. Pending grades stay with the workspace, not the departing owner; the screen says so.
  3. The departing owner keeps read access per the ARE-292 retention rules unless they leave fully.
  4. The transfer logs in the audit trail (ARE-170) with both parties.
  5. Members receive a lifecycle notification (ARE-429) on completion.
- **Data:** Transfer rows with checklist state.
- **API and events:** Workspace routes.
- **UI:** Transfer flow.
- **Repo placement:** Workspaces.
- **Dependencies:** ARE-170, ARE-292, ARE-367, ARE-429.
- **Acceptance:**
  - [ ] Checklist blocks until resolved (handler test).
  - [ ] Trail records transfer (handler test).
- **Test plan:** Handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
