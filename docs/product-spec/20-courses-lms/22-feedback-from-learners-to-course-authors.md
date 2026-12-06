# 20.22 Feedback from learners to course authors

**Status:** reachable - `packages/core/src/courses/feedback.ts` exists and the import graph reaches it; `packages/core/tests/courses-feedback.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on LMS-052 (item analysis), LMS-163 (changes under a learner) and LMS-167 (the change log). Grounded in `packages/db/src/schema.ts` (`courses` at line 355, `units` at line 383). A repo search for a feedback or review table in `packages/db/src` found none, so every table here is `new`. Feedback is private text that reaches the author, never a public score, never a ranking of courses or learners, and never tied to money.

### LMS-216 A learner leaves feedback on a unit

- **Parent / sub-features:** LMS-052, area 20. Children LMS-217 to LMS-218.
- **What it does:** A learner can send a short note about a unit to its author from the unit page.
- **Rules and edge cases:**
  - 1. A note is plain text up to 1000 characters, and longer text is refused with the count shown.
  - 2. The note is attached to the unit id and the course edition the learner was on.
  - 3. A note can be marked as one of three kinds: unclear, error, or suggestion.
  - 4. The learner sees their own notes and their state, sent or read by the author.
  - 5. A note is stored locally first and sent when online, per the offline queue rule.
  - 6. A learner can withdraw a note until the author has read it.
  - 7. No numeric rating, star or score exists on a note.
  - 8. A test sends a 1001 character note and asserts the refusal and count, then a valid note and asserts the stored edition.
- **Data:** `unit_feedback` (`new`): id, unit_id, edition, user_id, kind, body, state.
- **API and events:** `POST /api/units/:id/feedback`. Events: `unit.feedback.sent` (`new`).
- **UI:** a Feedback action on the unit page and a my-notes list.
- **Repo placement:** `apps/web/src/features/courses/feedback.tsx` (`new`), `packages/core/src/courses/feedback.ts` (`new`).
- **Dependencies:** LMS-052, LMS-130.
- **Acceptance:**
  - [ ] Kinds are limited to three values.
  - [ ] The rules above each have a test.
- **Test plan:** a length test; an edition-stamp test; a withdraw test..
- **Sources:** `packages/db/src/schema.ts:383`.
- **Baseline:** `[~]` the rules (`feedback.ts`), the table, the route, my-notes list and the `/courses/feedback` panel exist and are tested. The Feedback action on the unit page is built too (`UnitFeedbackAction`, mounted under the lesson): the unit is the page's, so the learner writes where the confusion happened, and the note goes into the same local queue, so it is listed and can be withdrawn on the notes page. One gap is recorded instead of papered over: this app keeps no course edition, so the action asks the learner which edition they are reading, prefilled with the last one they entered, rather than stamping the course's own.
- **Arabic and RTL:** The text field accepts Arabic, sets direction from the first strong letter, and the counter uses the user's numerals.

### LMS-217 The author's inbox of notes

- **Parent / sub-features:** LMS-216.
- **What it does:** An author reads the notes on their courses grouped by unit, newest first inside each unit.
- **Rules and edge cases:**
  - 1. The inbox shows only notes on courses the author owns or edits.
  - 2. Notes group by unit and show the kind, the edition and the age.
  - 3. An author marks a note read, and the learner's state changes to read.
  - 4. An author can reply with up to 1000 characters, and the reply is shown to that learner only.
  - 5. The inbox shows a count of unread notes per course, with no learner ranking.
  - 6. A note about an error can be turned into a change task for LMS-167's log.
  - 7. A learner's name is shown only if the learner chose to share it, and otherwise the note is anonymous to the author.
  - 8. A test as a non-owner asserts an empty inbox, and a test marks read and asserts the learner state.
- **Data:** `unit_feedback` plus `unit_feedback_reply` (`new`).
- **API and events:** `GET /api/courses/:id/feedback`. Events: `unit.feedback.read` (`new`).
- **UI:** an inbox grouped by unit.
- **Repo placement:** `apps/web/src/features/courses/feedback-inbox.tsx` (`new`).
- **Dependencies:** LMS-216.
- **Acceptance:**
  - [ ] Anonymous is the default.
  - [ ] The rules above each have a test.
- **Test plan:** a non-owner test; a read-state test; an anonymity test..
- **Sources:** LMS-167.
- **Baseline:** `[~]` the inbox, read, one reply and anonymity are built in the author studio; turning an error note into a change-log task (rule 6) is not built.
- **Arabic and RTL:** Unit groups read right to left and age uses the user's numerals.

### LMS-218 Notes that point at the same problem

- **Parent / sub-features:** LMS-216, LMS-217.
- **What it does:** Several notes on one unit are grouped so an author fixes the problem once.
- **Rules and edge cases:**
  - 1. Notes on one unit and one kind are listed together with a count.
  - 2. The grouping is a plain match on unit, kind and edition, not a model.
  - 3. An author can merge notes by hand into one issue, and merging keeps every note.
  - 4. A fix on the issue tells each learner once that the unit changed.
  - 5. A merged issue can be closed with a short reason.
  - 6. Closing never deletes the original notes.
  - 7. The count is shown to the author only.
  - 8. A test merges three notes and asserts one message per learner on close.
- **Data:** `feedback_issue` (`new`): id, unit_id, state, reason.
- **API and events:** the inbox write path. Events: `feedback.issue.closed` (`new`).
- **UI:** a grouped view and a merge action.
- **Repo placement:** `packages/core/src/courses/feedback.ts` (`new`).
- **Dependencies:** LMS-217, LMS-163.
- **Acceptance:**
  - [ ] Merging keeps all notes.
  - [ ] The rules above each have a test.
- **Test plan:** a merge test; a one-message test; a no-delete test..
- **Sources:** LMS-163.
- **Baseline:** `[~]` grouping, merge-keeps-all, close-with-reason and one message per learner are core rules with a route; sending the fix message through the notification path is not wired.
- **Arabic and RTL:** Counts use the user's numerals and the reason text can be Arabic.

### LMS-219 Reporting a wrong answer in an item

- **Parent / sub-features:** LMS-216, LMS-052.
- **What it does:** A learner can say an item's marked answer is wrong, and the report reaches the item's owner with the attempt attached.
- **Rules and edge cases:**
  - 1. A report is available on the result view of an item after it is marked.
  - 2. The report carries the item id, the bank version and the learner's answer.
  - 3. A report does not change the learner's mark by itself.
  - 4. An owner can accept a report, and acceptance records a bank correction.
  - 5. An accepted correction re-marks only the attempts allowed by LMS-210's rule for released marks.
  - 6. The learner is told once of the outcome.
  - 7. A report on an item shared across courses reaches the bank owner.
  - 8. A test reports an item, accepts it, and asserts new attempts use the corrected key while released marks stay.
- **Data:** `item_report` (`new`): item_id, bank_version, user_id, answer, state.
- **API and events:** `POST /api/items/:id/report`. Events: `item.report.accepted` (`new`).
- **UI:** a Report action on the result view.
- **Repo placement:** `packages/core/src/courses/item-report.ts` (`new`).
- **Dependencies:** LMS-210, LMS-052.
- **Acceptance:**
  - [ ] No mark changes on the report alone.
  - [ ] The rules above each have a test.
- **Test plan:** a no-auto-change test; a bank-owner routing test; an outcome message test..
- **Sources:** LMS-210.
- **Baseline:** `[~]` the report, owner routing and once-only outcome exist in `item-report.ts`, the route and `ReportWrongAnswer`; re-marking released attempts is not exercised here.
- **Arabic and RTL:** The report form shows the item in its own direction.

### LMS-220 Feedback is never a public score

- **Parent / sub-features:** LMS-216.
- **What it does:** The product does not publish ratings of a course, and this rule is testable.
- **Rules and edge cases:**
  - 1. No endpoint returns an aggregate rating of a course.
  - 2. No page shows stars, a score or a rank for a course or an author.
  - 3. Counts of notes are shown to the author only.
  - 4. Exports of a course never include learner notes.
  - 5. A learner's notes are deleted with the learner's account, per the deletion rule.
  - 6. Feedback text is never sent to a model or an outside service.
  - 7. A search over the routes asserts none returns a rating field.
  - 8. A test lists every course route and asserts no rating field in any response.
- **Data:** none beyond `unit_feedback`.
- **API and events:** none new.
- **UI:** none, this is a constraint.
- **Repo placement:** `packages/core/src/courses/feedback.ts` (`new`).
- **Dependencies:** LMS-216.
- **Acceptance:**
  - [ ] No rating exists.
  - [ ] The rules above each have a test.
- **Test plan:** a route-scan test; an export test; a deletion test..
- **Sources:** LMS-216.
- **Baseline:** `[~]` `feedback-guards.ts` scans for rating-shaped fields and feedback in exports, and the course-authoring route's responses are scanned in a test; a scan over every course route and the account-deletion wiring are not built.
- **Arabic and RTL:** Not applicable beyond LMS-216.

### LMS-221 Feedback while offline

- **Parent / sub-features:** LMS-216.
- **What it does:** A note written offline survives and sends once.
- **Rules and edge cases:**
  - 1. An offline note is saved to the local queue with a generated id.
  - 2. On reconnect the note is sent with that id, so a retry cannot create a duplicate.
  - 3. A note the server refuses is returned to the learner with the reason.
  - 4. The learner sees queued notes marked pending.
  - 5. A queued note can be edited or withdrawn before it sends.
  - 6. Queued notes survive a restart.
  - 7. A note older than 30 days in the queue is kept and flagged, not dropped.
  - 8. A test sends the same queued note twice and asserts one stored row.
- **Data:** the local queue store; `unit_feedback` id idempotency.
- **API and events:** the same write with the client id.
- **UI:** a pending marker.
- **Repo placement:** `packages/core/src/courses/feedback.ts` (`new`).
- **Dependencies:** LMS-216.
- **Acceptance:**
  - [ ] The client id makes it idempotent.
  - [ ] The rules above each have a test.
- **Test plan:** a duplicate-send test; a restart test; a refusal test..
- **Sources:** LMS-216.
- **Baseline:** `[~]` `feedback-queue.ts` (client id, edit, withdraw, refusal return, 30-day flag, restart round-trip) and the idempotent server write are built and tested; the panel keeps the queue in local storage and has not been driven in a browser or across a real restart. The stored write also keeps the note's course, unit, learner and edition fixed when the same client id arrives again: a retry may edit the words, the kind, the state and the read time, but it cannot move the note into another course's inbox or hand it to another learner, and a test asserts that and fails when the guard is removed.
- **Arabic and RTL:** Pending markers are text, not colour alone.

### LMS-222 What an author sees about a unit's confusion

- **Parent / sub-features:** LMS-217, LMS-052.
- **What it does:** A unit view shows notes beside the item analysis so the author sees both.
- **Rules and edge cases:**
  - 1. The view shows unit notes and item analysis from LMS-052 side by side.
  - 2. Only items with at least 10 attempts show a difficulty figure, and fewer shows not enough data.
  - 3. A note count above the unit's median is flagged as high, relative to the author's own units only.
  - 4. No comparison is drawn with other authors.
  - 5. The view states the data window in days.
  - 6. The view exports as plain text for the author only.
  - 7. The flag text says what the author could check, not what to change.
  - 8. A test with 9 attempts asserts not enough data and with 10 asserts a figure.
- **Data:** reads `unit_feedback` and item analysis.
- **API and events:** `GET /api/units/:id/insight`.
- **UI:** a two-column insight view.
- **Repo placement:** `apps/web/src/features/courses/insight.tsx` (`new`).
- **Dependencies:** LMS-052, LMS-217.
- **Acceptance:**
  - [ ] The 10 attempt floor is a proposal.
  - [ ] The rules above each have a test.
- **Test plan:** a threshold test; a no-comparison test; an export test..
- **Sources:** LMS-052.
- **Baseline:** `[~]` both sides are built and wired. The notes side (window in days, median flag, checks not changes, own units only, plain-text copy) and the item side: `packages/core/src/courses/item-analysis.ts` turns stored exam attempts into per-item attempts and the share not fully correct, and the course-authoring GET feeds it to `buildFeedbackInsight`, so a figure shows at 10 attempts and says not enough data below it. Two limits are stated in the view rather than hidden. An item belongs to the course and not to a unit, so its figure sits in the item column beside the unit notes instead of under one unit. And the median is taken over every unit the author has, silent ones included, so the view says how many units it covered and how many had a note, and says plainly when most units are silent and the median is zero. The route named above (`GET /api/units/:id/insight`) is not built: the view is served by the course-authoring GET the other feedback screens already use. A per-option breakdown and a distractor flag are not built, because an attempt stores a score per question and not the answers chosen.
- **Arabic and RTL:** The columns swap order in right to left.
