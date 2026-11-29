# 21.10 Study buddies and peer check

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on SOC-401..408, SOC-601..606 and SOC-1001 onward starts a new sub-range in this folder because SOC-701..908 are taken by the community and guild files. Grounded in `packages/core/src/online/index.ts` (room model, 500 character message cap, `filterContentSafety`) and the study session limits in `packages/core/src/study-session/model.ts`. A buddy is one other person the user chose to study with; nothing here exposes card content to them.

### SOC-1001 Pairing with one buddy

- **Parent / sub-features:** area 21 tutoring, SOC-303. Children SOC-1002 (peer check).
- **What it does:** A user can pair with one buddy at a time for a course, and the pairing is mutual, stated, and ends in one action by either side.
- **Rules and edge cases:**
  - 1. A pairing requires an invitation from one side and an explicit accept from the other, and neither side is paired by being added.
  - 2. A user has at most 3 active buddy pairings at once (`proposal`), each tied to a course, so the relationship has a purpose.
  - 3. Either side can end a pairing in one action with no reason required, and the other side is told it ended without being told why.
  - 4. The pairing screen states what the buddy will see before the user accepts, from the list in SOC-1008.
  - 5. A pairing with an inactive user for 30 days is marked dormant and stops sending nudges, and it can be revived by either side.
  - 6. Pairing never creates a group, a room or a shared deck.
  - 7. A pairing is not a league team and contributes nothing to a league score or a guild bonus.
  - 8. Ending a pairing keeps both users' study records untouched and removes the buddy's access to progress figures immediately.
- **Data:** `buddy_pairings` (`new`): id, course_id, user_a, user_b, state, created_at, ended_at, ended_by.
- **API and events:** `POST /api/buddies/invite`, `POST /api/buddies/:id/accept`, `DELETE /api/buddies/:id`. Events: `buddy.paired`, `buddy.ended` (`new`).
- **UI:** buddies section on the course page.
- **Repo placement:** `packages/core/src/buddies/pairing.ts` (`new`).
- **Dependencies:** SOC-401, SOC-403, SOC-1008.
- **Acceptance:**
  - [ ] A pairing needs an explicit accept from both sides.
  - [ ] The at most 3 pairings limit is enforced.
  - [ ] Ending needs no reason and removes progress access at once.
  - [ ] A pairing contributes nothing to a league or guild score.
- **Test plan:** unit tests for the invite and accept path and the limit; a test that ending removes access in the same request; a test that no league table is written.
- **Sources:** our design; the room and message model is read from `packages/core/src/online/index.ts`.
- **Baseline:** `[ ]` no buddy pairing exists.
- **Arabic and RTL:** The pairing screen reads right to left; the what they will see list is translated; display names keep direction.

### SOC-1002 Peer check on a written answer

- **Parent / sub-features:** SOC-1001, SOC-401. Children SOC-1003 (sessions).
- **What it does:** A user can ask their buddy to read one answer or one summary, and the buddy sees only what was sent, not the deck behind it.
- **Rules and edge cases:**
  - 1. A peer check sends one text of up to 2000 characters (`proposal`), chosen by the sender, and nothing else.
  - 2. The buddy sees the text and can reply with one comment of up to 1000 characters and a single stated verdict from a fixed list.
  - 3. The verdict list is: looks right, missing something, unclear, cannot tell, and it is stored as a code.
  - 4. The sender sees the verdict and comment and can accept it or ignore it; nothing is changed in the deck automatically.
  - 5. A peer check expires after 7 days (`proposal`) and the sender is told it expired rather than left waiting.
  - 6. At most 5 open checks per pairing (`proposal`), so a buddy is not turned into a queue.
  - 7. The text passes `filterContentSafety` before it is sent, and a blocked text is refused with the reason to the sender only.
  - 8. Neither side can forward a check to anyone else, and the record of the check is deleted 30 days after it closes.
- **Data:** `peer_checks` (`new`): id, pairing_id, sender_id, text, verdict, comment, state, created_at, closed_at.
- **API and events:** `POST /api/buddies/:id/checks`, `POST /api/buddies/checks/:checkId/respond`. Events: `peer_check.sent`, `peer_check.answered` (`new`).
- **UI:** check composer and inbox on the buddies section.
- **Repo placement:** `packages/core/src/buddies/checks.ts` (`new`), reusing `filterContentSafety`.
- **Dependencies:** SOC-1001, SOC-401, SOC-501.
- **Acceptance:**
  - [ ] Only the sent text is visible to the buddy.
  - [ ] The verdict is one of the five codes.
  - [ ] A check expires after 7 days and the sender is told.
  - [ ] The record is deleted 30 days after closing.
- **Test plan:** unit tests for the caps, the expiry and the deletion window with a fake clock; an access test that the deck is not reachable from the check; a test that a blocked text is refused.
- **Sources:** our design; the safety filter is read from `packages/core/src/online/index.ts`.
- **Baseline:** `[ ]` no peer check exists.
- **Arabic and RTL:** The text follows its own direction; the verdict labels are translated; the composer reads right to left.

### SOC-1003 Studying together in a shared session

- **Parent / sub-features:** SOC-1002, SOC-303. Children SOC-1004 (privacy).
- **What it does:** Two buddies can run a session at the same time with a shared timer, and each sees only the other's presence and count, never their cards or answers.
- **Rules and edge cases:**
  - 1. A shared session uses the room timer model already in `packages/core/src/online/index.ts` (pomodoro or freeform, 25 and 5 by default).
  - 2. The other side sees: present or away, and the count of items done in this session, and nothing else.
  - 3. Neither side sees a question, an answer, a grade or a deck name.
  - 4. A break is shared when both are in pomodoro mode, and the break starts when either side starts it, with the other side told.
  - 5. Either side can leave the shared session at any time and their own session continues locally.
  - 6. The shared session ends when both sides have left or the timer completes.
  - 7. Nothing from a shared session changes the user's target, cap or streak rules; the counts are the same counts a solo session produces.
  - 8. A shared session is not recorded as a room in the community sense and appears in no public list.
- **Data:** in memory for the session; `shared_sessions` (`new`): id, pairing_id, started_at, ended_at, a_count, b_count.
- **API and events:** realtime channel per pairing; `POST /api/buddies/:id/session`. Events: `shared_session.started`, `shared_session.ended` (`new`).
- **UI:** shared session screen.
- **Repo placement:** `packages/core/src/buddies/shared-session.ts` (`new`).
- **Dependencies:** SOC-1001, SOC-302, SOC-305.
- **Acceptance:**
  - [ ] The other side sees presence and a count only.
  - [ ] No card content crosses the shared session.
  - [ ] Leaving continues the user's own session.
  - [ ] A shared session appears in no public list.
- **Test plan:** a payload test asserting the shared session message has no card fields; a test that leaving ends only the shared part; a test that counts match a solo session's counts.
- **Sources:** the timer model and defaults are read from `packages/core/src/online/index.ts`.
- **Baseline:** `[~]` the room timer model exists; the buddy shared session is `[ ]`.
- **Arabic and RTL:** The shared screen reads right to left; the count uses locale digits; the presence label is translated.

### SOC-1004 What a buddy can see, and how to stop it

- **Parent / sub-features:** SOC-1003, SOC-601. Children SOC-1005.
- **What it does:** The buddy visibility list is short, stated before pairing, and every item can be turned off without ending the pairing.
- **Rules and edge cases:**
  - 1. A buddy can see: the course name, the days studied this week, the count of items done this week, and the current streak.
  - 2. A buddy cannot see: card text, answers, notes, grades, submission files, plan history, or any other course the user studies.
  - 3. Each of the four visible items has a switch, and turning one off hides it from the buddy from the next request.
  - 4. Hiding an item does not end the pairing and the buddy is not told which item was hidden, only that some figures are hidden.
  - 5. The switches are shown in the pairing screen before accepting and in settings after.
  - 6. The buddy's view is a projection with an allow list of fields, enforced by a test on the key set.
  - 7. A user can preview their own buddy view exactly as the buddy sees it, from settings.
  - 8. Deleting the account ends all pairings and the buddy sees nothing afterwards, matching REL-604.
- **Data:** `buddy_visibility` (`new`): pairing_id, user_id, show_course, show_days, show_count, show_streak.
- **API and events:** `PATCH /api/buddies/:id/visibility`. Events: none.
- **UI:** visibility switches in the pairing screen and settings, plus a preview.
- **Repo placement:** `packages/core/src/buddies/visibility.ts` (`new`).
- **Dependencies:** SOC-1001, SOC-601, SOC-605.
- **Acceptance:**
  - [ ] The buddy projection contains only the four listed fields, enforced by a test.
  - [ ] Each switch hides its field from the next request.
  - [ ] Hiding does not end the pairing.
  - [ ] The preview matches what the buddy sees.
- **Test plan:** a key set equality test on the projection; a switch test per field; a test that the preview and the buddy payload come from one function.
- **Sources:** our design; the allow list approach follows SOC-603 in this folder.
- **Baseline:** `[ ]` no buddy visibility exists.
- **Arabic and RTL:** The switches read right to left; the preview is rendered in the UI language; counts use locale digits.

### SOC-1005 Finding a buddy without a leaderboard

- **Parent / sub-features:** SOC-1004. Children SOC-1006.
- **What it does:** A user can look for a buddy on the same course, and the list is not ranked by performance, so a slower studier is not hidden.
- **Rules and edge cases:**
  - 1. The list shows users on the same course who have opted in to being findable, with their display name, language and stated study time.
  - 2. Opting in is off by default and is per course, and the setting says what becomes visible.
  - 3. The list is ordered by the closeness of the stated study time to the searcher's, then by recent activity, and never by score, streak or count.
  - 4. The list shows at most 20 candidates and states the count of others.
  - 5. No performance figure appears on a candidate card, and no filter by performance is offered.
  - 6. A user who opted out is never shown, including to a searcher who already saw them once.
  - 7. Inviting from the list sends a normal invite (SOC-1001) and a decline is not shown to the sender as a rejection of them.
  - 8. The search is rate limited to 20 searches a day (`proposal`) so the directory cannot be scraped.
- **Data:** `buddy_directory` (`new`): user_id, course_id, opted_in, study_time_band, updated_at.
- **API and events:** `GET /api/buddies/find?courseId=`. Events: none.
- **UI:** find a buddy screen.
- **Repo placement:** `packages/core/src/buddies/directory.ts` (`new`).
- **Dependencies:** SOC-1001, SOC-605, SOC-601.
- **Acceptance:**
  - [ ] Opting in is off by default and per course.
  - [ ] The order uses study time and recency, never a performance figure.
  - [ ] An opted out user never appears.
  - [ ] The search rate limit is enforced.
- **Test plan:** a sort test over fixture candidates asserting no score input; a test that an opted out user is excluded; a test at the search limit.
- **Sources:** our design; the no ranking rule follows the owner's preference for study tools that do not rank learners.
- **Baseline:** `[ ]` no directory exists.
- **Arabic and RTL:** Candidate cards read right to left; language labels are shown in their own script; study time bands use locale digits.

### SOC-1006 When a buddy goes quiet

- **Parent / sub-features:** SOC-1005. Children SOC-1007.
- **What it does:** A buddy who stops studying is not nagged and not shamed; the pairing goes dormant and the user is told once, without a count of the other person's failures.
- **Rules and edge cases:**
  - 1. A pairing is dormant after 14 days with no shared session and no peer check (`proposal`).
  - 2. The user is told once, and the notice says the pairing is quiet, not that the buddy failed.
  - 3. The dormant state shows neither side's counts, so a dormant pairing does not display a stale number.
  - 4. Either side can revive with one action, which resets the dormant date and sends no notice to the other side beyond the pairing becoming active.
  - 5. A pairing dormant for 90 days is offered for removal with a single action, and removal needs no reason.
  - 6. No notice about a buddy is ever sent to a third party, a group, a league or a teacher.
  - 7. The buddy's own streak is never mentioned in any notice about dormancy.
  - 8. Dormancy is computed by a job and its run is recorded, matching the retention job style in REL-601.
- **Data:** `buddy_pairings.dormant_at` (`new` column).
- **API and events:** `POST /api/buddies/:id/revive`. Events: `buddy.dormant` (`new`).
- **UI:** dormant label on the buddies section.
- **Repo placement:** `packages/core/src/buddies/lifecycle.ts` (`new`), job in `apps/worker/src/buddies.ts` (`new`).
- **Dependencies:** SOC-1001, SOC-708, REL-601.
- **Acceptance:**
  - [ ] A dormant pairing shows no counts.
  - [ ] The notice says quiet, not failed, and mentions no streak.
  - [ ] Reviving needs no notice to the other side beyond the state.
  - [ ] No buddy notice reaches a group or a teacher.
- **Test plan:** fake clock tests for the 14 and 90 day thresholds; a copy test asserting the notice contains no failure wording; a test that the payload has no counts when dormant.
- **Sources:** our design; the job style follows REL-601.
- **Baseline:** `[ ]` no dormancy exists.
- **Arabic and RTL:** The dormant label and notice are translated; no count is shown so no digit formatting applies.

### SOC-1007 Reporting a buddy and leaving safely

- **Parent / sub-features:** SOC-1006, SOC-501. Children SOC-1008.
- **What it does:** A user can report a buddy and end the pairing in the same action, so leaving a bad pairing does not require staying in it to report.
- **Rules and edge cases:**
  - 1. The report reasons are: harassment, sharing someone else's work, unwanted contact, and other with a line of text.
  - 2. Reporting ends the pairing immediately and blocks new invitations between the two users.
  - 3. The block is mutual for invitations and is not disclosed as a report; the other user sees only that the pairing ended.
  - 4. The report goes to the app's moderation path with the same handling as SOC-501, and the reporter is told the outcome in one line when it closes.
  - 5. A reported user cannot see who reported them, and the report record is visible to moderators only.
  - 6. A user who is reported and cleared can be invited again only by a third party's pairing or after 90 days (`proposal`).
  - 7. Repeated reports against one user are counted, and the count is visible to moderators only.
  - 8. The reporter's own study records and course progress are untouched by reporting.
- **Data:** `buddy_reports` (`new`): id, pairing_id, reporter_id, reported_id, reason_code, note, state, created_at; `buddy_blocks` (`new`): user_a, user_b, created_at.
- **API and events:** `POST /api/buddies/:id/report`. Events: `buddy.reported` (`new`).
- **UI:** report action on the pairing screen with an end pairing confirmation.
- **Repo placement:** `packages/core/src/buddies/reports.ts` (`new`).
- **Dependencies:** SOC-1001, SOC-501, SOC-506.
- **Acceptance:**
  - [ ] Reporting ends the pairing in the same action.
  - [ ] The other user sees only that the pairing ended.
  - [ ] The reporter is told the outcome when the report closes.
  - [ ] Study records are untouched by reporting.
- **Test plan:** unit tests for the end-and-block path; a test that the other user's payload carries no report field; a test that progress rows are unchanged.
- **Sources:** our design; the moderation path restates SOC-501 and the mutual block follows SOC-506.
- **Baseline:** `[ ]` no buddy report exists.
- **Arabic and RTL:** Reason labels are translated; the note field accepts Arabic; the end pairing confirm is plain text.

### SOC-1008 What a buddy never sees

- **Parent / sub-features:** SOC-1007, SOC-603. Children none.
- **What it does:** One page states the boundary of a buddy relationship in plain words, so a user knows what they are sharing before they share it.
- **Rules and edge cases:**
  - 1. The page lists the four visible items from SOC-1004 and the never visible list: card text, answers, notes, grades, submissions, other courses, plan history and messages outside the pairing.
  - 2. It states that the buddy cannot see a count of the user's failures, only counts of work done, and only if the switch is on.
  - 3. It states that a shared session shows presence and a count, and nothing else.
  - 4. It states that ending the pairing removes access immediately and that a report also blocks invitations.
  - 5. The page is reachable from the pairing screen, the buddies section and settings, and it is one screen long.
  - 6. The page version is recorded with each pairing so a later change is visible to both sides.
  - 7. It states that the app does not tell the buddy when the user is online outside a shared session, matching SOC-801.
  - 8. Every claim on the page is checked by a test against the projection in SOC-1004, so the copy cannot drift from the code.
- **Data:** none new.
- **API and events:** none.
- **UI:** `apps/web/app/buddies/what-they-see/page.tsx` (`new`).
- **Repo placement:** copy with the buddies pages; the projection test lives with `packages/core/src/buddies/visibility.ts`.
- **Dependencies:** SOC-1004, SOC-1001, SOC-801.
- **Acceptance:**
  - [ ] The visible and never visible lists match the projection, enforced by a test.
  - [ ] The page states the immediate access removal on ending.
  - [ ] The page states no presence outside a shared session.
  - [ ] The page version is recorded with each pairing.
- **Test plan:** a test that the copy list and the projection key set are the same data source; a copy review against the four acceptance points.
- **Sources:** our design; the presence rule restates SOC-801.
- **Baseline:** `[ ]` no such page exists.
- **Arabic and RTL:** The page reads right to left and is written in the UI language; the two lists are read in order with the never visible list second.
