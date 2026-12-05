# 21.11 Tutor availability and matching

**Status:** reachable - `packages/core/src/tutoring/availability.ts` exists and the import graph reaches it; `packages/core/tests/tutoring-lifecycle.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on SOC-401..408 and SOC-1001..1008. This file extends tutoring (area 21 tutoring) with the part that decides who can help whom and when. The rule from SOC-401 stands: the app records sessions and never moves money, so there is no price, no charge, no payout and no booking fee anywhere below.

### SOC-1101 Availability windows a tutor states

- **Parent / sub-features:** area 21 tutoring, SOC-406. Children SOC-1102 (matching).
- **What it does:** A tutor states the windows when they are willing to help, in their own zone, and a learner can only ask inside a window.
- **Rules and edge cases:**
  - 1. A window has a weekday, a start time, an end time and a zone, and at most 20 windows are stored per tutor (`proposal`).
  - 2. Windows are stored as absolute times per week in the tutor's zone, and the learner sees them converted to their own zone with the tutor's zone named.
  - 3. A window shorter than 30 minutes is refused, and a window overlapping another of the same weekday is refused with the overlapping one named.
  - 4. A tutor can pause all availability in one action, and the pause is shown to learners as no availability rather than as a hidden tutor.
  - 5. A window in the past this week is not offered; windows roll forward weekly and a changed zone moves them with the tutor's zone.
  - 6. Nothing about a window implies a commitment to accept; a request inside a window can still be declined.
  - 7. The windows are visible to signed in users on the same course only, and never to the public web.
  - 8. A tutor with no windows set is shown as having no stated availability, not as unavailable forever, and the difference is stated in one line.
- **Data:** `tutor_windows` (`new`): id, tutor_id, weekday, start_minute, end_minute, zone, paused.
- **API and events:** `POST /api/tutors/windows`, `DELETE /api/tutors/windows/:id`, `POST /api/tutors/pause`. Events: `tutor.windows_changed` (`new`).
- **UI:** availability editor in the tutoring section.
- **Repo placement:** `packages/core/src/tutoring/availability.ts` (`new`).
- **Dependencies:** SOC-401, SOC-406, CAL-004.
- **Acceptance:**
  - [x] A window shorter than 30 minutes is refused.
  - [ ] Overlapping windows on the same weekday are refused with the overlap named.
  - [ ] A learner sees windows in their zone with the tutor's zone named.
  - [x] A tutor with no windows is shown as no stated availability.
- **Test plan:** unit tests for the minimum length and the overlap; a zone conversion test across two zones and a daylight saving boundary; a test for the no windows case.
- **Sources:** our design; the zone rules restate CAL-004 and PLN-176.
- **Baseline:** `[ ]` no availability windows exist.
- **Arabic and RTL:** The editor reads right to left; times use locale digits with the zone label; weekday names are translated.

### SOC-1102 Matching a request to a tutor who can help

- **Parent / sub-features:** SOC-1101, SOC-403. Children SOC-1103 (session record).
- **What it does:** A learner asks for help with a course and topic, and the app offers tutors who teach that course and are available in the next 7 days, with no ranking by rating.
- **Rules and edge cases:**
  - 1. The request states the course, an optional topic and a preferred time range, and the range defaults to the next 7 days.
  - 2. Candidates are filtered by: teaches that course, has a window inside the range, and has not declined this learner twice.
  - 3. Candidates are ordered by the earliest window inside the range, then by whether they taught the course before, and never by a rating, a count of sessions or a response speed.
  - 4. At most 10 candidates are shown and the count of others is stated.
  - 5. A learner can send the request to one tutor at a time, or open it to all candidates, and the two are stated clearly.
  - 6. An open request expires after 72 hours (`proposal`) and the learner is told rather than left waiting.
  - 7. A tutor sees the request with the course, the topic and the time range, and no other learner detail until they accept.
  - 8. A tutor declining states a reason from a fixed list and the learner sees the reason but not the tutor's identity as a rejection of them.
- **Data:** `tutor_requests` (`new`): id, learner_id, course_id, topic, range_start, range_end, mode (single, open), state, created_at.
- **API and events:** `POST /api/tutors/requests`, `POST /api/tutors/requests/:id/accept`, `POST /api/tutors/requests/:id/decline`. Events: `tutor.request_sent`, `tutor.request_accepted`, `tutor.request_declined` (`new`).
- **UI:** request form and the tutor's request list.
- **Repo placement:** `packages/core/src/tutoring/matching.ts` (`new`).
- **Dependencies:** SOC-1101, SOC-403, SOC-406.
- **Acceptance:**
  - [x] No rating, session count or response speed affects the order.
  - [x] A tutor who declined twice does not appear for that learner.
  - [x] An open request expires after 72 hours with a message.
  - [x] A decline shows a reason and no identity judgement.
- **Test plan:** a sort test over fixture candidates asserting only the two stated inputs; a test for the two decline rule; a fake clock test for the 72 hour expiry.
- **Sources:** our design; the no ranking rule restates SOC-1005 and the no money rule restates SOC-401.
- **Baseline:** `[x]` implemented in `packages/core/src/tutoring/matching.ts`.
- **Arabic and RTL:** The request form reads right to left; the candidate list shows times in the learner's zone; counts use locale digits.

### SOC-1103 What a session record holds

- **Parent / sub-features:** SOC-1102. Children SOC-1104 (no money).
- **What it does:** An accepted request becomes a session record with a time, both parties, the course and what was covered, and the record is the only artefact of the session.
- **Rules and edge cases:**
  - 1. The record holds the start and end time, both user ids, the course, the topic, a note of up to 500 characters from each side and a state of scheduled, held or missed.
  - 2. The state is set to held when both sides confirm or when the end time passes and neither marked it missed, and the rule is stated in the record view.
  - 3. A session can be marked missed by either side within 48 hours (`proposal`), and the other side is told and can add one line.
  - 4. The record never holds a price, a payment, a rate or an amount, and a test asserts no money field exists on the table.
  - 5. The record is visible to the two parties and to nobody else, including a course teacher.
  - 6. A note is plain text and is never shown to the other party unless the writer marks it shared, which is off by default.
  - 7. The record is kept for 12 months (`proposal`) and then deleted, matching REL-601.
  - 8. A session record never changes a learner's progress, streak, badge or league figure.
- **Data:** `tutor_sessions` (`new`): id, request_id, tutor_id, learner_id, course_id, starts_at, ends_at, tutor_note, learner_note, note_shared, state.
- **API and events:** `POST /api/tutors/sessions/:id/state`. Events: `tutor.session_held`, `tutor.session_missed` (`new`).
- **UI:** session record page.
- **Repo placement:** `packages/core/src/tutoring/sessions.ts` (`new`).
- **Dependencies:** SOC-1102, SOC-401, REL-601.
- **Acceptance:**
  - [x] No money field exists on the record, enforced by a test.
  - [x] The held rule is stated and applied from the stored times.
  - [x] A note is private unless marked shared.
  - [ ] A session changes no progress, streak, badge or league figure.
- **Test plan:** a schema test for money fields; a state machine test for held and missed; a test that an unshared note is absent from the other party's payload.
- **Sources:** our design; the no money rule restates SOC-401 and the retention restates REL-601.
- **Baseline:** `[ ]` no session record exists.
- **Arabic and RTL:** The record reads right to left; times use locale digits; notes follow their own direction.

### SOC-1104 Why there is no payment here

- **Parent / sub-features:** SOC-1103. Children SOC-1105.
- **What it does:** One page states that the app does not take payment for tutoring, so a learner and a tutor settle anything between themselves and the app is not a party to it.
- **Rules and edge cases:**
  - 1. The page states that no money moves through the app, in the first sentence, and it is linked from every request and session screen.
  - 2. It states that the app does not set a rate, does not hold funds, does not refund and does not arbitrate a disagreement about payment.
  - 3. It states that asking for payment through the app's messaging is not allowed, and that a report can be made if it happens.
  - 4. The page never suggests an amount, a range or a market rate, and a test asserts no such text or field exists.
  - 5. It states that session records exist for the participants' own reference and are not an invoice.
  - 6. The page is reachable without signing in, so a learner can read it before asking for help.
  - 7. A message that appears to ask for payment is not auto blocked, because that would break legitimate offline arrangements; the page instead gives the report path.
  - 8. The page version is recorded with each request so a later change is visible.
- **Data:** none new.
- **API and events:** none.
- **UI:** `apps/web/app/tutoring/no-payment/page.tsx` (`new`).
- **Repo placement:** copy with the tutoring pages; the assertion test lives with the tutoring module.
- **Dependencies:** SOC-1103, SOC-401, SOC-506.
- **Acceptance:**
  - [ ] The first sentence states that no money moves through the app.
  - [ ] No amount, range or rate appears in the copy, enforced by a test.
  - [ ] The page is reachable without signing in.
  - [ ] The report path is named.
  - [ ] The page version is recorded with each request.
- **Test plan:** a text scan test over the copy for currency patterns; an access test for the public route; a copy review against the four points.
- **Sources:** our design; the no money rule restates SOC-401 in this folder.
- **Baseline:** `[ ]` no such page exists.
- **Arabic and RTL:** The page reads right to left in Arabic and states the same three facts; no figure appears so no digit formatting applies.

### SOC-1105 Tutor standing without a public rating

- **Parent / sub-features:** SOC-1104. Children SOC-1106.
- **What it does:** A tutor's standing comes from facts the app can prove, such as the courses they teach and whether they have completed training material, and not from a star rating.
- **Rules and edge cases:**
  - 1. A tutor profile shows the courses they teach, the languages they help in, and a badge for having completed the app's tutor guidance material.
  - 2. The profile shows no star rating, no review text and no count of sessions in the first version, and the file states that choice plainly.
  - 3. A learner can report a bad session through SOC-506, and the report goes to moderation rather than to a public score.
  - 4. The guidance badge is earned by completing the material, which is recorded, and it is removed if the material changes substantially and the tutor has not re-read it.
  - 5. The profile shows a stated response expectation taken from the tutor's own windows, not from measured response times.
  - 6. A tutor can hide their profile from search while keeping their windows, and the two settings are separate.
  - 7. Nothing on the profile compares tutors with each other.
  - 8. The badge and the profile fields are data with tests, so a later change to add a rating is a visible decision rather than a quiet addition.
- **Data:** `tutor_profiles` (`new`): user_id, courses (jsonb), languages, guidance_completed_at, guidance_version, hidden.
- **API and events:** `PATCH /api/tutors/profile`. Events: none.
- **UI:** tutor profile page.
- **Repo placement:** `packages/core/src/tutoring/profile.ts` (`new`).
- **Dependencies:** SOC-1101, SOC-506, LMS-067.
- **Acceptance:**
  - [ ] No rating, review text or session count appears on the profile, enforced by a test.
  - [ ] The guidance badge is removed when the material changes and is not re-read.
  - [ ] Hiding the profile leaves windows intact.
  - [ ] Nothing compares tutors with each other.
- **Test plan:** a projection key set test; a test for the badge removal on a version change; a test that hiding leaves windows readable to the tutor.
- **Sources:** our design; the report path restates SOC-506 and the no ranking rule restates SOC-1005.
- **Baseline:** `[ ]` no tutor profile exists.
- **Arabic and RTL:** The profile reads right to left; language labels are shown in their own script; course names keep direction.

### SOC-1106 When a tutor stops tutoring

- **Parent / sub-features:** SOC-1105. Children SOC-1107.
- **What it does:** A tutor can stop, and the app cancels only future requests, tells the learners once, and keeps the session records that already exist.
- **Rules and edge cases:**
  - 1. Stopping clears the windows, hides the profile and declines open requests with a stated reason.
  - 2. Learners with a scheduled session in the next 7 days are told once each, and the session is marked cancelled by the tutor with no penalty attached anywhere.
  - 3. Session records already held are kept for their retention period and are unchanged.
  - 4. A tutor who stops can return at any time, and returning requires setting windows again rather than restoring the old ones silently.
  - 5. The stop is recorded with the time and the count of requests declined, and no content.
  - 6. A learner whose session was cancelled by the tutor can request again from the same course and is not blocked.
  - 7. Stopping never deletes the tutor's account and never touches their own study records.
  - 8. A tutor with a session marked missed in the last 30 days is shown the guidance material link when they stop, as a suggestion, not a requirement.
- **Data:** `tutor_stops` (`new`): tutor_id, stopped_at, declined_count, resumed_at.
- **API and events:** `POST /api/tutors/stop`, `POST /api/tutors/resume`. Events: `tutor.stopped`, `tutor.resumed` (`new`).
- **UI:** stop action in the tutoring settings.
- **Repo placement:** `packages/core/src/tutoring/lifecycle.ts` (`new`).
- **Dependencies:** SOC-1101, SOC-1103, REL-101.
- **Acceptance:**
  - [ ] Stopping clears windows and declines open requests with a reason.
  - [ ] Learners with a scheduled session are told once.
  - [ ] Held session records are unchanged.
  - [ ] Returning requires new windows.
- **Test plan:** unit tests for the stop path and the decline counts; a test that a held record is unchanged; a test that resuming with no windows leaves the tutor unlisted.
- **Sources:** our design; the record rule restates SOC-1103.
- **Baseline:** `[ ]` no stop path exists.
- **Arabic and RTL:** The stop confirm reads right to left; the notice to a learner is translated; counts use locale digits.

### SOC-1107 A learner who keeps asking

- **Parent / sub-features:** SOC-1106, SOC-506. Children SOC-1108.
- **What it does:** A learner who sends many requests is limited, so tutors are not flooded, and the limit is stated when it applies.
- **Rules and edge cases:**
  - 1. A learner can have at most 3 open requests at once and 10 requests in 7 days (`proposal`).
  - 2. Hitting a limit shows a message that names the limit and when it resets.
  - 3. A request declined by a tutor counts toward the 7 day limit but does not block a new request to a different tutor.
  - 4. A learner with 5 declines in 7 days sees one line suggesting the course material and the discussion search before asking again, and the suggestion is dismissible.
  - 5. A tutor can block one learner from requesting them, and the block is invisible to the learner beyond a decline.
  - 6. A block is recorded with the tutor, the learner and the time, and is reviewable by moderation if the learner reports it.
  - 7. No limit is applied to accepting help, only to asking.
  - 8. The limits are data with tests, so changing them is a visible decision.
- **Data:** `tutor_blocks` (`new`): tutor_id, learner_id, created_at.
- **API and events:** `POST /api/tutors/blocks`. Events: none.
- **UI:** the limit message and the block action for a tutor.
- **Repo placement:** `packages/core/src/tutoring/limits.ts` (`new`).
- **Dependencies:** SOC-1102, SOC-506, SOC-1007.
- **Acceptance:**
  - [ ] Both limits are enforced and the message names them.
  - [ ] A decline does not block a request to another tutor.
  - [ ] A tutor block is invisible to the learner beyond a decline.
  - [ ] Accepting help is never limited.
- **Test plan:** unit tests for both limits with fake clocks; a test for the block invisibility; a test that accepting is unlimited.
- **Sources:** our design; the block shape follows SOC-1007.
- **Baseline:** `[ ]` no limits exist.
- **Arabic and RTL:** The limit message is translated; the reset time uses locale digits; the suggestion line reads right to left.

### SOC-1108 Tutoring and the rest of the app, kept apart

- **Parent / sub-features:** SOC-1107, SOC-603. Children none.
- **What it does:** One statement says what tutoring is not: it is not graded, it does not change progress, and a tutor's help is not a promise about an exam.
- **Rules and edge cases:**
  - 1. The statement appears on the request screen, the session record and the tutor profile, in one sentence each, and the three are the same text.
  - 2. It states that a session is not graded and changes no score or progress.
  - 3. It states that a tutor is another user of the app, not a member of the app's staff, unless their profile says so.
  - 4. It states that no money moves through the app, linking SOC-1104.
  - 5. It states that a tutor cannot see the learner's cards, notes or other courses, matching SOC-1004.
  - 6. The statement is data in one place, and a test asserts all three screens render the same string.
  - 7. Editing the statement is a reviewed change with its version recorded with each request.
  - 8. The statement never promises an outcome and never uses the word guarantee, and a test asserts the word is absent.
- **Data:** none new.
- **API and events:** none.
- **UI:** the three screens above.
- **Repo placement:** `packages/core/src/tutoring/notice.ts` (`new`).
- **Dependencies:** SOC-1104, SOC-1004, LMS-057.
- **Acceptance:**
  - [ ] All three screens render the same statement string.
  - [ ] The statement states no grading and no progress change.
  - [ ] It links the no payment page.
  - [ ] The word guarantee is absent, enforced by a test.
- **Test plan:** a string equality test across the three renders; a text scan for the word guarantee; a copy review against the five points.
- **Sources:** our design; the honesty rule restates LMS-057 and PLN-187.
- **Arabic and RTL:** The statement is translated and reads right to left on all three screens.
