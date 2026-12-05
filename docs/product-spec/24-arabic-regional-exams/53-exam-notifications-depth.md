# 24.53 Exam notifications depth (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry in `00-index.md` (block ARE-426+). Anchors: countdowns ARE-158, NCH block, result notification ARE-332, workspace scope NCH-005.

### ARE-426 Countdown cadence per exam

- **Parent / sub-features:** ARE-158.
- **What it does:** each exam's countdown notifications follow a cadence the learner tunes per exam: 7, 3, 1 days and day-of, each toggleable.
- **Rules and edge cases:**
  1. Defaults are 7, 1 and day-of; the cadence shows when setting the exam date.
  2. Day-of notifications include the exam time when known, in the learner's timezone (TWF block).
  3. Expected dates (ARE-338) mark their notifications as expected-date-based.
  4. Cadence changes apply to future notifications only; already-scheduled ones reschedule cleanly.
  5. The per-exam cadence overrides the global default, never the other way.
- **Data:** Cadence rows per exam.
- **API and events:** Notification routes; exam routes.
- **UI:** Cadence editor.
- **Repo placement:** Exams area; notifications.
- **Dependencies:** ARE-158, ARE-338, NCH-002, TWF-001.
- **Acceptance:**
  - [ ] Reschedule on cadence change (handler test).
  - [ ] Expected marker present (unit test).
- **Test plan:** Handler; unit.
- **Sources:** Research (gap6 notifications); our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-427 Grading-progress notifications for learners

- **Parent / sub-features:** ARE-426.
- **What it does:** learners opt into a notification when their attempt finishes grading, per exam.
- **Rules and edge cases:**
  1. The notification is generic by default (NCH-003): your results are ready, no score.
  2. The opt-in lives on the attempt receipt (ARE-392) and in notification settings.
  3. Manual-graded exams state typical grading wait honestly where the teacher set an expectation.
  4. The notification deep-links to the result page (ARE-327).
  5. No repeated reminders fire for unviewed results.
- **Data:** Opt-in flags per attempt.
- **API and events:** Notification routes.
- **UI:** Opt-in toggle.
- **Repo placement:** Exam-sim; notifications.
- **Dependencies:** ARE-327, ARE-332, ARE-392, ARE-426, NCH-003.
- **Acceptance:**
  - [ ] Generic content default (unit test).
  - [ ] Deep link correct (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Research (gap6); our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-428 Teacher queue notifications

- **Parent / sub-features:** ARE-426.
- **What it does:** teachers get digest-style notifications for grading queue state: new submissions since last visit, never per-submission pings.
- **Rules and edge cases:**
  1. The digest batches into the workspace channel (NCH-005) at most 3 times a day (`proposal`).
  2. The digest content shows counts only; no answer content.
  3. Dispute filings (ARE-276) notify individually as they need timely response.
  4. The teacher mutes per exam or per workspace with the NCH-005 controls.
  5. All notifications respect quiet hours except disputes where the teacher exempted them (NCH-002).
- **Data:** Notification preference rows.
- **API and events:** Notification routes.
- **UI:** Digest settings.
- **Repo placement:** Workspaces; notifications.
- **Dependencies:** ARE-217, ARE-276, NCH-002, NCH-004, NCH-005.
- **Acceptance:**
  - [ ] Batching cap holds (handler test).
  - [ ] Disputes notify individually (handler test).
- **Test plan:** Handler.
- **Sources:** Research (gap6, gap6b); our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Digest renders RTL where the locale is Arabic.

### ARE-429 Workspace lifecycle notifications

- **Parent / sub-features:** ARE-426.
- **What it does:** members get notified of workspace events that affect them: archived, closed, role changes, retention milestones.
- **Rules and edge cases:**
  1. Each event type lists its notification text template in the workspace settings so teachers see what members receive.
  2. Retention milestones (ARE-292) notify 7 days before access ends (`proposal`).
  3. Lifecycle notifications are transactional and cannot be muted (NCH-005 rule), stated plainly.
  4. The texts exist in both locales from day one.
  5. Notifications link the exact relevant screen.
- **Data:** Event notification rows.
- **API and events:** Workspace routes; notification routes.
- **UI:** Lifecycle notices.
- **Repo placement:** Workspaces; notifications.
- **Dependencies:** ARE-292, ARE-367, ARE-369, NCH-005.
- **Acceptance:**
  - [ ] Templates visible to teachers (UI test).
  - [ ] Milestone timing correct (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Both locales ship together.

### ARE-430 Exam reminder escalation for missed mocks

- **Parent / sub-features:** ARE-382.
- **What it does:** a missed planned mock triggers one gentle re-offer the next day, once, with reschedule as the primary action.
- **Rules and edge cases:**
  1. The re-offer shows the plan context (week 3 of 8) without failure language.
  2. Dismissing the re-offer ends it; no escalation chain exists.
  3. Rescheduling uses the ARE-382 series shift with preview.
  4. The notification respects quiet hours and channels (NCH block).
  5. The feature toggles off in exam settings.
- **Data:** Re-offer state rows.
- **API and events:** Notification routes; planning module.
- **UI:** Re-offer notification.
- **Repo placement:** Exams area; notifications.
- **Dependencies:** ARE-382, ARE-426, NCH-001, NCH-002.
- **Acceptance:**
  - [ ] Exactly one re-offer (handler test).
  - [ ] Reschedule preview accurate (UI test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### ARE-431 Notification delivery audit

- **Parent / sub-features:** ARE-426.
- **What it does:** a per-exam audit lists notifications sent, scheduled and skipped with reasons (quiet hours, muted channel).
- **Rules and edge cases:**
  1. The audit lives on the exam's notification settings screen.
  2. Skipped entries state their reason in plain words.
  3. The audit covers 30 days (`proposal`) of history.
  4. Delivery states come from the scheduler, not guesses.
  5. The audit renders offline from local rows.
- **Data:** Notification log rows.
- **API and events:** Notification routes.
- **UI:** Audit list.
- **Repo placement:** Exams area; settings.
- **Dependencies:** ARE-426, NCH-001, NCH-002.
- **Acceptance:**
  - [ ] Skips carry reasons (unit test).
  - [ ] Audit matches scheduler records (unit test).
- **Test plan:** Unit.
- **Sources:** Research (gap6b); our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
