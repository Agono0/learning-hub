# 21.4 Tutoring and peer help

**Status:** reachable - `apps/web/app/tutor/page.tsx` exists and the import graph reaches it; `packages/core/tests/tutoring-attendance.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Prefix `SOC`, range 4xx. No human tutoring model exists in the repo; `apps/web/app/tutor/page.tsx` and `apps/web/app/voice-tutor/page.tsx` are AI tutor surfaces. These entries are new design. Nothing here moves money: the app records that a session happened, never charges, holds or refunds funds, so no paid service is a dependency.

### SOC-401 Tutor profile and the subjects a person offers

- **Parent / sub-features:** area 21 tutoring. Children SOC-402 (requests), SOC-407 (safeguarding).
- **What it does:** A person can offer tutoring in named subjects at a level and in a language, with a short introduction. The tutor profile is separate from the learner profile, and a learner profile never reveals that someone tutors.
- **Rules and edge cases:**
  - 1. A tutor profile has a headline of up to 120 characters, an introduction of up to 2000, and at most 10 subject entries.
  - 2. A subject entry is a course already in the catalog plus its level, so a tutor cannot claim a subject that does not exist in the app.
  - 3. Offered languages come from the app's language list and are shown as language names, not flags.
  - 4. A tutor profile is opt-in and is never created from study activity. Being good at a subject lists nobody as a tutor.
  - 5. The profile states whether the person charges, as yes or no with an optional note. No price is stored and no payment is processed.
  - 6. A profile can be paused, which hides it from discovery and keeps existing sessions.
  - 7. Badges are limited to what the app can check: device verified, and course completed in the app. Nothing else is badged.
  - 8. Deleting a tutor profile keeps past session records for both sides, with the profile shown as removed.
- **Data:** `tutor_profiles` (`new`): userId, headline, intro, languages, charges, note, pausedAt. `tutor_subjects` (`new`): profileId, courseId, level.
- **API and events:** `POST /api/tutors/profile`, `PATCH /api/tutors/profile`, `GET /api/tutors/:id`. Events: tutor.published, tutor.paused.
- **UI:** tutor profile page with an edit form and a discovery card (SOC-402).
- **Repo placement:** `packages/core/src/tutoring/profile.ts` (`new`), page under `apps/web/app/tutors` (`new`), handlers under `apps/web/src/server/handlers/tutoring` (`new`).
- **Dependencies:** LMS-020 course model, SOC-601 profiles.
- **Acceptance:**
  - [ ] A subject that is not in the catalog cannot be added.
  - [ ] A tutor profile is never created automatically.
  - [ ] Pausing hides the profile and keeps sessions.
  - [ ] No price field exists in the schema.
- **Test plan:** handler tests for subject validation and pause; a schema review for a price column; UI test for the removed state.
- **Sources:** our design. Tutor marketplaces were not fetched for this entry and nothing is cited from them.
- **Baseline:** `[ ]` no tutoring model. The two tutor pages are AI surfaces.
- **Arabic and RTL:** Headline and introduction render with `dir=auto`; subject names come from the catalog in their own language.

### SOC-402 Finding a tutor and asking for a session

- **Parent / sub-features:** SOC-401. Children SOC-403 (session), SOC-408 (cancellations).
- **What it does:** A learner searches by subject, level and language, sees who is available, and sends a request with a proposed time and a short description. The tutor accepts, declines or proposes another time.
- **Rules and edge cases:**
  - 1. Search filters are subject, level, language and availability in the next 14 days (`proposal`). An empty filter set returns nothing, so the page does not dump every tutor.
  - 2. A request carries a subject, a proposed start, a duration of 30, 45 or 60 minutes (`proposal`) and a message of up to 500 characters.
  - 3. A learner has at most 3 open requests at a time (`proposal`), so one person cannot flood every tutor.
  - 4. A tutor answers within 72 hours (as built, `OPEN_REQUEST_MS`). An unanswered request expires and both sides see expired, not declined.
  - 5. A counter-proposal replaces the original time and needs the learner's acceptance. Two counters in a row end the request.
  - 6. A request never reveals either side's contact details. All coordination happens inside the app.
  - 7. A tutor can set a weekly cap on accepted sessions, and the cap is visible to a requester as availability.
  - 8. A request for a subject the tutor does not offer is refused with the subject named.
- **Data:** `tutor_requests` (`new`): id, tutorId, learnerId, subjectCourseId, startsAt, minutes, message, state, expiresAt. Migration 040 or later.
- **API and events:** `GET /api/tutors/search`, `POST /api/tutor-requests`, `POST /api/tutor-requests/:id/answer`, `POST /api/tutor-requests/:id/counter`. Events: request.sent, request.accepted, request.declined, request.expired.
- **UI:** search page with filters, request dialog, and an inbox for both roles.
- **Repo placement:** `packages/core/src/tutoring/requests.ts` (`new`), handler under `apps/web/src/server/handlers/tutoring` (`new`).
- **Dependencies:** SOC-401, SOC-408, area 13 notifications.
- **Acceptance:**
  - [ ] A fourth open request is refused with the limit.
  - [ ] An unanswered request expires at 72 hours and is not shown as declined.
  - [ ] Two counters in a row end the request.
  - [ ] No contact detail appears in any request view.
- **Test plan:** handler tests for the cap, expiry and counter rules; a response check for contact fields; UI test for the expired state.
- **Sources:** our design.
- **Baseline:** `[ ]` no requests.
- **Arabic and RTL:** Times use the viewer's zone and format; the message follows its own direction; the subject is a translated catalog name.

### SOC-403 The session itself, and the record it leaves

- **Parent / sub-features:** SOC-402. Children SOC-404 (notes).
- **What it does:** An accepted request becomes a session with a room. Both sides join with the same code, the timer runs, and at the end each side can rate. The record states attendance, including no-shows.
- **Rules and edge cases:**
  - 1. A session uses the room model from SOC-301, so the same code, timer and chat rules apply.
  - 2. The room opens 10 minutes before the start and closes 15 minutes after the end (`proposal`); joining outside that window is refused with the window shown.
  - 3. Attendance is recorded per side as joined, joined late or absent, from actual room joins, not from a checkbox.
  - 4. A session with one side absent is recorded as a no-show for the other side and counts in the tutor's cap accounting.
  - 5. The rating is 1 to 5 with an optional comment of up to 300 characters, and both sides rate each other. A rating is visible only as an aggregate, never attributed to a person.
  - 6. Ratings are not editable after 7 days (`proposal`).
  - 7. The record never includes what was discussed. Chat follows SOC-304 and is not retained.
  - 8. A session record is kept for both sides after either profile is removed, with the other side's display name reduced to a handle.
- **Data:** `tutor_sessions` (`new`): id, requestId, roomCode, startsAt, endsAt, tutorJoinedAt, learnerJoinedAt, tutorRating, learnerRating. Migration 040 or later.
- **API and events:** `POST /api/tutor-sessions/:id/join`, `POST /api/tutor-sessions/:id/rate`. Events: session.joined, session.completed, session.no-show.
- **UI:** session card with the join button, the window and the rating form after the end.
- **Repo placement:** `packages/core/src/tutoring/sessions.ts` (`new`), reusing `packages/core/src/online/index.ts` (exists).
- **Dependencies:** SOC-301, SOC-304, SOC-402.
- **Acceptance:**
  - [ ] Joining 16 minutes after the end is refused with the window.
  - [ ] An absent side produces a no-show record for the other.
  - [ ] A rating is shown only as an aggregate.
  - [ ] A rating edit after 7 days is refused.
- **Test plan:** handler tests for the window, attendance and rating rules; UI test for the rating states.
- **Sources:** our design; the room model is verified in `packages/core/src/online/index.ts`.
- **Baseline:** `[ ]` no session record.
- **Arabic and RTL:** The window text is a translated sentence with both times inline; ratings use locale digits and stars with an accessible label.

### SOC-404 Session notes and follow-up work

- **Parent / sub-features:** SOC-403.
- **What it does:** After a session the tutor can leave a short note and up to three follow-up tasks for the learner. The learner accepts them into their own plan, and nothing is added without acceptance.
- **Rules and edge cases:**
  - 1. A note is up to 1000 characters and is visible to both sides only.
  - 2. A follow-up carries a title, an optional due date and an optional link to a lesson or deck.
  - 3. A follow-up arrives as a proposal. Accepting creates a real task in the learner's planner; declining leaves nothing.
  - 4. A tutor cannot see whether the learner accepted, only that the note was delivered, so a follow-up is not a compliance check.
  - 5. An accepted follow-up keeps a link to the session, so the task explains where it came from.
  - 6. The learner can edit or delete an accepted task like any other task.
  - 7. Notes are deleted when either side deletes their account, and the session record keeps only that a note existed.
  - 8. A note is never inserted into a shared deck or course.
- **Data:** `session_notes` (`new`): sessionId, authorId, body; `session_followups` (`new`): sessionId, learnerId, taskId, state.
- **API and events:** `POST /api/tutor-sessions/:id/notes`, `POST /api/tutor-sessions/:id/followups`, `POST /api/followups/:id/accept`. Events: note.added, followup.accepted, followup.declined.
- **UI:** notes panel after the session and a follow-up list with accept and decline.
- **Repo placement:** `packages/core/src/tutoring/notes.ts` (`new`), task creation through `packages/core/src/tasks` (exists).
- **Dependencies:** SOC-403, area 19 planning.
- **Acceptance:**
  - [ ] A follow-up creates no task until accepted.
  - [ ] An accepted task links back to the session.
  - [ ] The tutor cannot see acceptance.
  - [ ] A note is never added to a shared deck.
- **Test plan:** handler tests for accept and decline; db test for the task link; UI test for the empty state.
- **Sources:** our design.
- **Baseline:** `[ ]` no notes or follow-ups.
- **Arabic and RTL:** Notes follow their own direction; the follow-up list shows titles with `dir=auto`; dates use the learner's calendar.

### SOC-405 Peer help: asking a question and accepting an answer

- **Parent / sub-features:** area 21 tutoring.
- **What it does:** A learner posts a question attached to a lesson, deck or card, others answer, and the asker accepts one answer. The question and the accepted answer stay with the item, so the next person with the same problem finds it.
- **Rules and edge cases:**
  - 1. A question is attached to one item: a lesson, a deck or a card. A question with no attachment is refused, because it has no home.
  - 2. The question body is up to 1000 characters and an answer is up to 1000.
  - 3. Only the asker accepts an answer. Accepting a second answer replaces the first, and the replacement is visible in the history.
  - 4. An accepted answer is pinned above the others and is shown to anyone who opens the item.
  - 5. A question closes 30 days after the last activity (`proposal`); a closed question is readable and cannot be answered.
  - 6. The asker can delete their own question, which removes it and its answers, after one confirmation naming the answer count.
  - 7. Answers are ordered by accepted first, then by a small helpfulness score from reactions, then by time.
  - 8. A question about a card never exposes the card's answer text, and the answer form warns against pasting it.
- **Data:** `peer_questions` (`new`): id, authorId, targetKind, targetId, body, acceptedAnswerId, state, closedAt. `peer_answers` (`new`): id, questionId, authorId, body, reactions, acceptedAt.
- **API and events:** `POST /api/questions`, `POST /api/questions/:id/answers`, `POST /api/answers/:id/accept`. Events: question.asked, answer.posted, answer.accepted.
- **UI:** a question panel on the lesson, deck and card pages, with the accepted answer at the top.
- **Repo placement:** `packages/core/src/peer-help/questions.ts` (`new`), pages `apps/web/app/courses/lesson` and the deck page (exist).
- **Dependencies:** SOC-501, SOC-601.
- **Acceptance:**
  - [ ] A question without an attachment is refused.
  - [ ] Only the asker can accept, and replacing an accepted answer is recorded.
  - [ ] A closed question accepts no new answers.
  - [ ] Deleting a question names the answer count first.
- **Test plan:** handler tests for accept, replace and close; UI test for the pinned answer; a check that no answer text leaks into a question body.
- **Sources:** our design.
- **Baseline:** `[ ]` no peer help.
- **Arabic and RTL:** Bodies use per-item direction; the accepted mark is a word plus a check glyph, not colour alone.

### SOC-406 Reputation from accepted answers, without ranking learners

- **Parent / sub-features:** SOC-405.
- **What it does:** Helpful answers give the author a small reputation that unlocks nothing paid and is never shown as a public leaderboard of learners. It marks a helpful person, it does not grade anyone.
- **Rules and edge cases:**
  - 1. Reputation rises by 10 for an accepted answer and 2 for a helpful reaction (`proposal`), and never falls.
  - 2. Reputation is private by default and can be shown on the profile by choice.
  - 3. There is no global ranking of learners. The only ranked list is the league in SOC-201, which is opt-in and based on activity.
  - 4. Reputation is per subject when the question was attached to a subject, and the subject figure is shown beside the total.
  - 5. Reputation unlocks no feature and no discount, so it cannot become a currency.
  - 6. A removed question or answer removes its reputation in the same transaction.
  - 7. A person can hide the display at any time, and the number is kept for the aggregate.
  - 8. Reputation is never shown on a tutor card in place of a rating, because the two measure different things.
- **Data:** `reputation_events` (`new`): id, userId, subjectCourseId, delta, reason, at. Aggregate read, not stored.
- **API and events:** internal writes from SOC-405; `GET /api/reputation/me`. Events: reputation.changed.
- **UI:** a small line on the profile when the person chose to show it.
- **Repo placement:** `packages/core/src/peer-help/reputation.ts` (`new`).
- **Dependencies:** SOC-405, SOC-401.
- **Acceptance:**
  - [ ] An accepted answer adds exactly 10 and a reaction adds 2.
  - [ ] No global learner ranking exists in any route.
  - [ ] Removing an answer removes its reputation.
  - [ ] Reputation unlocks no feature.
- **Test plan:** unit tests on the deltas; a route review confirming no ranking endpoint; handler test for the removal transaction.
- **Sources:** our design. The deliberate absence of a learner leaderboard follows the argument against public student ranking in `../23-brainstorm-original-ideas/original-idea-14-classroom-operations.md` (OI-Z2, our own idea file).
- **Baseline:** `[ ]` no reputation.
- **Arabic and RTL:** The number uses locale digits; the subject label is a catalog name in its own language.

### SOC-407 Safeguarding rules for tutoring involving minors

- **Parent / sub-features:** SOC-401, SOC-403.
- **What it does:** When a learner states they are under 18, tutoring follows stricter rules: a guardian can see the session list, outside contact is never offered, and a report reaches a person quickly.
- **Rules and edge cases:**
  - 1. Age band is self-declared and optional. Declaring under 18 turns on the stricter rules, and the app never infers age from a school grade or a course.
  - 2. A minor's session list is visible to a linked guardian account, which sees times, tutor handle and subject, not chat or notes.
  - 3. Contact details are never exchanged in any tutoring flow for any age. This restates SOC-402 rule 6 because it matters most for minors.
  - 4. A report from a minor's account is flagged for review within 24 hours (`proposal`) and sits at the top of the moderation queue.
  - 5. A tutor reported by two different minors is suspended from new requests pending review, a reversible state.
  - 6. A session with a minor is never private with no record. The room record shows join times for both sides, which is the accountability the app can actually provide.
  - 7. The rules are shown to a tutor before their first session with a declared minor, once, in plain words.
  - 8. Nothing claims to verify a guardian relationship. The link is self-declared and is labelled as such.
- **Data:** `profiles.ageBand` (`proposal`), `guardian_links` (`new`): minorId, guardianId, createdAt, confirmedAt.
- **API and events:** `POST /api/guardian-links`, `POST /api/guardian-links/:id/confirm`. Events: guardian.linked, minor.report-flagged.
- **UI:** guardian view of the session list, and the rules card before a first session.
- **Repo placement:** `packages/core/src/tutoring/safeguarding.ts` (`new`), handler under `apps/web/src/server/handlers/tutoring` (`new`).
- **Dependencies:** SOC-402, SOC-501, SOC-601.
- **Acceptance:**
  - [ ] Declaring under 18 enables the stricter rules immediately.
  - [ ] The guardian view shows times and handles but no chat or notes.
  - [ ] A minor's report is flagged within the review target.
  - [ ] The guardian link is labelled as self-declared.
- **Test plan:** handler tests for the age band switch and the guardian view fields; a review of the guardian response body; UI test for the rules card.
- **Sources:** our design. No child-safety framework is cited, because none was fetched, and the limits are stated as our own.
- **Baseline:** `[ ]` no age band, no guardian link.
- **Arabic and RTL:** The rules card is a translated page; the guardian view uses the same date and time formatting as the learner view.

### SOC-408 Cancellations, no-shows and the record without money

- **Parent / sub-features:** SOC-402, SOC-403.
- **What it does:** Either side can cancel a session, with different consequences before and after a cutoff. No-show records are kept and shown to both sides. Nothing is charged, refunded or held.
- **Rules and edge cases:**
  - 1. Cancelling more than 12 hours before the start (`proposal`) is free and records no mark.
  - 2. Cancelling inside 12 hours records a late cancellation on the canceller's record and notifies the other side.
  - 3. Not joining within 10 minutes of the start records a no-show for the absent side.
  - 4. Three no-shows in 30 days (`proposal`) pauses a tutor's new requests for 7 days, and the pause is shown to requesters.
  - 5. A learner with three no-shows in 30 days can still request, and the tutor sees the count before accepting.
  - 6. There is no fee, deposit, hold or penalty payment anywhere. The booking screen says so once, so nobody expects a charge.
  - 7. A record can be disputed once, and the dispute goes to the moderation queue with both sides' statements.
  - 8. Counts leave the display after 90 days (`proposal`) and are kept only for the dispute record.
- **Data:** `session_events` (`new`): sessionId, kind (cancel, late-cancel, no-show, dispute), side, at, note.
- **API and events:** `POST /api/tutor-sessions/:id/cancel`, `POST /api/tutor-sessions/:id/dispute`. Events: session.cancelled, session.disputed, tutor.paused.
- **UI:** cancel action with the cutoff shown, a record line on both profiles, and a dispute form.
- **Repo placement:** `packages/core/src/tutoring/attendance.ts` (`new`).
- **Dependencies:** SOC-403, SOC-501.
- **Acceptance:**
  - [ ] A cancellation 13 hours before the start records no mark.
  - [ ] A no-show is recorded from the join record, not from a report.
  - [ ] A tutor pause after three no-shows is visible to requesters.
  - [ ] No payment field or charge action exists.
- **Test plan:** handler tests at both sides of the cutoff; a schema review for payment fields; UI test for the pause line.
- **Sources:** our design.
- **Baseline:** `[ ]` no attendance record.
- **Arabic and RTL:** The cutoff is a translated sentence with the number inline; counts use locale digits.
