# 24.21 Teacher exam board (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-216+). Anchors: share modules (verified), grading entries ARE-040..059, aggregates ARE-038.

### ARE-216 Teacher exam board overview

- **Parent / sub-features:** ARE-008.
- **What it does:** teachers get one board per workspace: their exams with submission counts, grading queue depth and adherence warnings.
- **Rules and edge cases:**
  1. Each exam tile shows submitted count over distributed count, ungraded count, and the embargo state (ARE-200).
  2. Ordering: exams with ungraded work first, then by date.
  3. The board shows aggregates only (ARE-038 thresholds); no per-member rows here.
  4. Empty board links the distribution flow (ARE-193).
- **Data:** Aggregate rows (existing concept).
- **API and events:** Board route.
- **UI:** Teacher board.
- **Repo placement:** Workspaces; exams area.
- **Dependencies:** ARE-008, ARE-038, ARE-193, ARE-200.
- **Acceptance:**
  - [ ] Tiles show counts matching fixture data (UI test).
- **Test plan:** UI; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Counts per FMT-001; layout per LAN-002.

### ARE-217 Grading queue

- **Parent / sub-features:** ARE-216.
- **What it does:** a single queue across the teacher's exams lists answers awaiting manual grading, ordered by wait time.
- **Rules and edge cases:**
  1. Queue items show exam, question, wait time, and anonymized mode state (ARE-173).
  2. Filters: per exam, per question type, flagged answers first (ARE-166).
  3. Grading from the queue opens the full context (question, answer, rubric) without losing queue position.
  4. The queue refreshes live while open; position shifts animate gently (ACC-026).
- **Data:** Attempt answer rows (existing concept).
- **API and events:** Grading routes.
- **UI:** Grading queue.
- **Repo placement:** Grading area.
- **Dependencies:** ARE-048, ARE-166, ARE-173, ARE-216.
- **Acceptance:**
  - [ ] Queue order matches wait time (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Answer text renders bidi-safe (ARB-003).

### ARE-218 Member progress view

- **Parent / sub-features:** ARE-216.
- **What it does:** per member, the teacher sees exam attempts, scores and adherence, never card contents or notes.
- **Rules and edge cases:**
  1. The view lists the member's attempts per exam with scores and dates (CAL-024).
  2. Adherence shows as the ARE-138 percentage with its window named.
  3. The teacher exports this view per member as PDF (ARE-155 layout).
  4. Members know teachers see this: the share terms (ARE-008) name it.
- **Data:** Attempt rows; adherence computations.
- **API and events:** Member progress route.
- **UI:** Member view; export action.
- **Repo placement:** Workspaces; grading area.
- **Dependencies:** ARE-008, ARE-048, ARE-138, ARE-155, CAL-024.
- **Acceptance:**
  - [ ] The response contains no card content fields (handler test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-219 Class comparison across exams

- **Parent / sub-features:** ARE-216.
- **What it does:** the teacher compares aggregate results across exams: average score per exam, section difficulty ranking, and trend over the term.
- **Rules and edge cases:**
  1. All rows respect ARE-038 minimum-member thresholds; thin groups show suppressed.
  2. Section difficulty ranks by average per-section score with attempt counts shown.
  3. Trends need 2+ exams; a single exam shows its point without a line (ARE-146 rule).
  4. Exports follow ARE-149 rules with the class statement.
- **Data:** Aggregate computations.
- **API and events:** Board routes.
- **UI:** Comparison screen.
- **Repo placement:** Workspaces; stats area.
- **Dependencies:** ARE-038, ARE-146, ARE-149, ARE-216.
- **Acceptance:**
  - [ ] Groups under the threshold render suppressed (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Charts have table twins (ACC-003).

### ARE-220 Teacher announcements on exams

- **Parent / sub-features:** ARE-216.
- **What it does:** the teacher posts a short announcement pinned to an exam (correction, hint, schedule note) that members see on the exam row.
- **Rules and edge cases:**
  1. One active announcement per exam; posting a new one replaces and archives the old.
  2. Announcements optionally notify (ARE-161 throttle applies).
  3. Members see the announcement with its date; expired exams hide it.
  4. Announcements are plain text, 280 characters (`proposal`), no formatting.
- **Data:** Announcement rows. New migration, number assigned at implementation.
- **API and events:** Exam routes; notification-center.
- **UI:** Announcement composer; exam row pin.
- **Repo placement:** Workspaces; exams area.
- **Dependencies:** ARE-082, ARE-161, ARE-216.
- **Acceptance:**
  - [ ] A replaced announcement archives and stays readable (handler test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Announcement text renders bidi-safe.

### ARE-221 Co-teacher roles

- **Parent / sub-features:** ARE-216.
- **What it does:** a teacher adds co-teachers per workspace with roles: grader (queue only) or full (distribute, grade, announce).
- **Rules and edge cases:**
  1. Role grants list exactly what each role can do; the member accepts with the scope shown.
  2. Graders never see the distribution or announcement actions.
  3. Role changes apply immediately and log to the audit area (ARE-170 trail).
  4. Removing a co-teacher reassigns their ungraded queue items back to the owner.
- **Data:** Role rows. New migration, number assigned at implementation.
- **API and events:** Workspace routes.
- **UI:** Role management.
- **Repo placement:** Workspaces.
- **Dependencies:** ARE-008, ARE-170, ARE-216, ARE-217.
- **Acceptance:**
  - [ ] A grader role request to distribute refuses (handler test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Role names are catalog entries.
