# 24.65 Exam question feedback loops depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-498+). Anchors: disputes ARE-085, bank ARE-375, analytics ARE-308, editor ARE-419.

### ARE-498 Per-question issue reports

- **Parent / sub-features:** ARE-085.
- **What it does:** distinct from scoring disputes, learners report question-quality issues (typo, unclear wording, wrong language tag) with one tap from results review.
- **Rules and edge cases:**
  1. Report categories are fixed and small (typo, unclear, media, translation, other-with-text).
  2. Reports attach the question id and attempt context automatically; the learner adds only the category and optional text.
  3. The flow states reports go to the exam's teachers, not a central team.
  4. Reporting works offline and queues (QUE-001 rules).
  5. Reports never affect the reporter's score; the copy says so.
- **Data:** Issue report rows.
- **API and events:** Exam routes.
- **UI:** Report action in review.
- **Repo placement:** Results; exam player.
- **Dependencies:** ARE-085, ARE-480, QUE-001.
- **Acceptance:**
  - [ ] Offline report queues (integration test).
  - [ ] No score impact (handler test).
- **Test plan:** Integration; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-499 Teacher issue inbox

- **Parent / sub-features:** ARE-498.
- **What it does:** teachers see per-question issue counts and reports in an inbox, linked to the editor at the exact question.
- **Rules and edge cases:**
  1. The inbox groups by exam then question, with per-category counts.
  2. Resolving a report requires a resolution choice (fixed, wontfix with reason, duplicate) and notifies no one automatically, stated.
  3. Fixing from the inbox opens the editor at the question (ARE-419) with the report attached.
  4. The inbox shows report velocity per question so teachers spot widespread problems.
  5. Bank questions (ARE-375) carry their issue counts into the bank view.
- **Data:** Resolution rows.
- **API and events:** Exam routes; workspace routes.
- **UI:** Issue inbox.
- **Repo placement:** Workspaces; exam editor.
- **Dependencies:** ARE-375, ARE-419, ARE-498.
- **Acceptance:**
  - [ ] Grouping correct (unit test).
  - [ ] Editor deep-link (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-500 Difficulty signal from attempts

- **Parent / sub-features:** ARE-308.
- **What it does:** per-question stats (success rate, time, skip rate) feed back to the question's bank row as observed difficulty, kept separate from authored difficulty.
- **Rules and edge cases:**
  1. Observed difficulty shows beside authored difficulty in the bank, labeled as observed.
  2. The numbers state their sample size; below a threshold they mark as insufficient.
  3. Observed stats never auto-change authored fields; suggestions list for the teacher.
  4. Member privacy rules (ARE-308) suppress small cohorts.
  5. The stats compute from attempt rows; no separate tracking exists.
- **Data:** Computed stats per question.
- **API and events:** Analytics routes.
- **UI:** Bank difficulty columns.
- **Repo placement:** Workspaces; exam editor.
- **Dependencies:** ARE-308, ARE-375, ARE-499.
- **Acceptance:**
  - [ ] Observed vs authored separate (UI test).
  - [ ] Sample threshold (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-501 Question revision triggers

- **Parent / sub-features:** ARE-499.
- **What it does:** when a live exam's question is fixed, the revision flow states the impact on in-flight and completed attempts.
- **Rules and edge cases:**
  1. The flow lists affected attempt counts before publishing the fix.
  2. Auto-graded corrections offer regrade with the dispute-evidence rules (ARE-470) applying to changes.
  3. The revision notes in the question's history (ARE-378) with the linked issue reports.
  4. Learners with completed attempts see the correction note in their review where it changed their score.
  5. Fixes to bank questions propagate per the bank's fork rules (ARE-379).
- **Data:** Revision rows with links.
- **API and events:** Exam routes.
- **UI:** Revision flow.
- **Repo placement:** Exam editor; workspaces.
- **Dependencies:** ARE-378, ARE-379, ARE-470, ARE-499.
- **Acceptance:**
  - [ ] Impact listed pre-publish (unit test).
  - [ ] Regrade per rules (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-502 Feedback loop metrics

- **Parent / sub-features:** ARE-499.
- **What it does:** workspace analytics show the loop's health: reports per exam, resolution rate, median time-to-resolution.
- **Rules and edge cases:**
  1. Metrics present as workspace health indicators, never teacher rankings.
  2. The view states what the numbers do not measure (report quality, learner satisfaction).
  3. Exports include in the workspace export (ARE-370).
  4. Metrics compute from report and resolution rows only.
  5. The view exists for teachers, not learners.
- **Data:** Computed from report rows.
- **API and events:** Analytics routes.
- **UI:** Loop metrics view.
- **Repo placement:** Workspaces.
- **Dependencies:** ARE-370, ARE-499, ARE-501.
- **Acceptance:**
  - [ ] Metric math correct (unit test).
  - [ ] No ranking framing (copy review).
- **Test plan:** Unit; copy review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-503 Learner report status visibility

- **Parent / sub-features:** ARE-498.
- **What it does:** the learner sees their submitted reports with status (open, resolved, wontfix) and the resolution note where the teacher wrote one.
- **Rules and edge cases:**
  1. The list lives in the learner's exam history area.
  2. Status changes notify per NCH settings; the list always shows current state regardless.
  3. Resolved reports link the fixed question's current version.
  4. The learner can withdraw an open report; withdrawal records, stated.
  5. No teacher identity shows beyond the workspace display name.
- **Data:** Report status rows.
- **API and events:** Exam routes.
- **UI:** My reports list.
- **Repo placement:** Results; exam library.
- **Dependencies:** ARE-498, ARE-499, ARE-501, NCH-001.
- **Acceptance:**
  - [ ] Status visible (handler test).
  - [ ] Withdrawal recorded (handler test).
- **Test plan:** Handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
