# 21.19 Finding a tutor and agreeing a session

**Status:** reachable - `packages/core/src/online/index.ts` exists and the import graph reaches it; `packages/core/tests/tutoring-notes.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on SOC-1501..1508 (safeguarding, reporting, records) and SOC-1301..1308 (rooms and their lifetime). Grounded in the room model in `packages/core/src/online/index.ts` (title and topic limits, the room code alphabet that excludes `0`, `1`, `I`, `L` and `O`, the 500-character message limit, and the pomodoro/freeform timer modes at 25 and 5 minutes), in `packages/core/src/permissions/index.ts` for the notification permission ids, and in the finding that the repo has no tutor profile table, no session-request table and no payment path of any kind. Tutoring carries no price, no payout and no fee anywhere in this file; where money would sit, the file says the product does not take it.

### SOC-1901 A tutor listing that says what it does and does not verify

- **Parent / sub-features:** SOC-1502, area 21. Children SOC-1902 (the request), SOC-1907 (what is not claimed).
- **What it does:** A person looking for help sees tutors by subject, language and availability, and the listing states plainly which of those a tutor typed about themselves and which the app checked.
- **Rules and edge cases:**
  - 1. A listing shows the subjects a tutor offers, the languages they teach in, and the hours they say they are available, each labelled as self-declared.
  - 2. The app checks nothing about qualifications in this release, and the listing says so in one line rather than in a footnote.
  - 3. A tutor's display name is the group alias style name they chose, not a legal name, and no identity document is collected.
  - 4. Search filters by subject and language, and the result states how many tutors were excluded by each filter.
  - 5. A listing shows a tutor's session count and the average session length from real records, and shows neither a rating nor a ranking, per SOC-1406.
  - 6. A tutor with no sessions yet shows zero rather than an estimate or a "new" badge that implies quality.
  - 7. A listing cannot be sorted by price, because there is no price, and the sort options are availability and session count.
  - 8. A test searches a subject with two filters and asserts the excluded counts, and a test asserts no rating field is rendered.
- **Data:** a tutor profile (`new`): user_id, subjects, languages, availability windows, declared_note.
- **API and events:** `GET /api/tutors?subject=&language=`. Events: none.
- **UI:** the tutor list and the profile sheet.
- **Repo placement:** `packages/core/src/tutoring/search.ts` (`new`).
- **Dependencies:** SOC-1502, SOC-1406.
- **Acceptance:**
  - [ ] Self-declared fields are labelled as such.
  - [ ] The app claims no qualification check.
  - [ ] No rating or ranking appears.
  - [ ] No price field exists.
- **Test plan:** the filter-excluded-count test; a no-rating-render test; a zero-session display test.
- **Sources:** our design; the absence of a tutor table and any payment path was checked across `packages/db/src/schema.ts` at the checked commit.
- **Arabic and RTL:** The listing mirrors, and a subject name in one script inside a listing in another keeps its direction.

### SOC-1902 Asking for a session, with a time and no money

- **Parent / sub-features:** SOC-1901. Children SOC-1903 (accepting).
- **What it does:** A learner asks a tutor for a session at a proposed time, the request states what will happen in it, and nothing is charged.
- **Rules and edge cases:**
  - 1. A request carries the subject, the proposed start time in the learner's zone with the zone named, a stated length from a fixed set (`proposal`: 25, 50, 75 minutes), and one sentence about what they want help with.
  - 2. The request states that the session is free and that the app takes no payment, in the same screen where the time is chosen.
  - 3. The sentence about what they want is limited to 500 characters, matching the room message limit, and is shown to the tutor before accepting.
  - 4. A request does not create a room until it is accepted, per SOC-1903.
  - 5. A learner may have one open request per tutor and a stated number overall (`proposal`: 3), and a further request is refused with the open ones listed.
  - 6. The proposed time must be in the future and within a stated window (`proposal`: 14 days), and a past time is refused with the current time shown.
  - 7. A request to a tutor whose availability does not cover the time is allowed but the request states the mismatch, so the tutor is not surprised.
  - 8. A test files a request with a past time and asserts the refusal shows the current time in the learner's zone.
- **Data:** a session request (`new`): learner_id, tutor_id, subject, starts_at, minutes, note, state.
- **API and events:** `POST /api/tutoring/requests`. Events: `tutoring.requested` (`new`).
- **UI:** the request sheet.
- **Repo placement:** `packages/core/src/tutoring/requests.ts` (`new`).
- **Dependencies:** SOC-1901.
- **Acceptance:**
  - [ ] The request states the time with its zone and the length.
  - [ ] It states that no payment is taken.
  - [ ] Open-request limits are enforced and listed.
  - [ ] A past time is refused with the current time shown.
- **Test plan:** the past-time refusal test; an open-request-limit test; an availability-mismatch statement test.
- **Sources:** our design; the message limit matches `packages/core/src/online/index.ts` (500 characters).
- **Arabic and RTL:** The time reads in the learner's zone and format, and the sheet mirrors.

### SOC-1903 Accepting, declining and the room that follows

- **Parent / sub-features:** SOC-1902, SOC-1301. Children SOC-1904 (cancelling).
- **What it does:** A tutor accepts or declines, and an accepted request creates one room with a stated lifetime rather than a permanent channel.
- **Rules and edge cases:**
  - 1. Accepting creates a room for the accepted time with the stated length, using the same room model as any other room, including the code alphabet.
  - 2. Declining requires no reason, and the learner sees a plain decline rather than a silent expiry.
  - 3. A request that is not answered within a stated time (`proposal`: 48 hours or the start time, whichever is first) expires and says so to both sides.
  - 4. The room opens a stated time before the start (`proposal`: 10 minutes) and not earlier, and the link works only for the two people in the request.
  - 5. A third person cannot join an accepted tutoring room, and there is no invite path into it.
  - 6. The room keeps the standard timer controls from SOC-1306, and the tutor does not get a stronger lock than the learner.
  - 7. The room's lifetime is the session length plus a stated grace (`proposal`: 15 minutes), after which it closes and what remains follows SOC-1307.
  - 8. A test accepts a request and asserts one room exists, opens at start minus 10 minutes, and admits exactly two people.
- **Data:** the room tables (exist) plus `session_requests.state`.
- **API and events:** `POST /api/tutoring/requests/:id/accept`, `.../decline`. Events: `tutoring.accepted`, `tutoring.declined`, `tutoring.expired` (`new`).
- **UI:** the tutor's request list and the room entry.
- **Repo placement:** `packages/core/src/tutoring/requests.ts` (`new`) over `packages/core/src/online/index.ts` (exists).
- **Dependencies:** SOC-1902, SOC-1301, SOC-1306.
- **Acceptance:**
  - [ ] Accepting creates exactly one room with a stated lifetime.
  - [ ] Declining needs no reason and is visible.
  - [ ] An unanswered request expires and says so.
  - [ ] No third person can join.
- **Test plan:** the one-room test; an expiry test with a fake clock; a third-person refusal test.
- **Sources:** `packages/core/src/online/index.ts` (room model and timer modes), SOC-1306, SOC-1307.
- **Baseline:** `[ ]` no request model and no room-from-request path.
- **Arabic and RTL:** The request list mirrors, and the room code is read letter by letter without direction.

### SOC-1904 Cancelling and not turning up

- **Parent / sub-features:** SOC-1903. Children SOC-1905 (the record).
- **What it does:** Either side can cancel with a stated consequence, and a no-show is recorded as what it is rather than as a cancellation.
- **Rules and edge cases:**
  - 1. Cancelling before the start is allowed by either side, with a stated notice expectation (`proposal`: 2 hours) that is shown, not enforced.
  - 2. A cancellation after the room opens closes the room and tells the other person once.
  - 3. A no-show is recorded when the session time has passed and one side never joined the room, and the record names which side.
  - 4. A no-show is not published as a rating and does not appear in the tutor listing, per SOC-1901; it is visible to the two people and to support.
  - 5. Three no-shows by one side within a stated period (`proposal`: 90 days) suspend new requests from that side for a stated period (`proposal`: 14 days), and the suspension states why and until when.
  - 6. A cancellation is never counted as a no-show, and the two states are distinct in the record.
  - 7. A person can dispute a no-show through the support path in REL-1507, and a dispute is a record rather than a message that disappears.
  - 8. A test cancels before the start and asserts no no-show row, and a test has one side never join and asserts a no-show naming that side.
- **Data:** `session_requests.state` gains `cancelled`, `no_show_learner`, `no_show_tutor` (`new` values).
- **API and events:** `POST /api/tutoring/requests/:id/cancel`. Events: `tutoring.cancelled`, `tutoring.no_show` (`new`).
- **UI:** the cancel action and the record line.
- **Repo placement:** `packages/core/src/tutoring/requests.ts` (`new`).
- **Dependencies:** SOC-1903, REL-1507.
- **Acceptance:**
  - [ ] Cancelling is allowed with a stated notice expectation.
  - [ ] A no-show names the side and is not a rating.
  - [ ] Repeated no-shows suspend new requests with a stated reason.
  - [ ] A dispute leaves a record.
- **Test plan:** the cancel-not-no-show test; the never-joined test; a suspension-threshold test with a fake clock.
- **Sources:** our design; the support path is REL-1507.
- **Baseline:** `[ ]` no cancellation or no-show states.
- **Arabic and RTL:** The cancel confirmation mirrors and states the notice expectation as a duration, not a clock time.

### SOC-1905 The notes a session leaves, and who reads them

- **Parent / sub-features:** SOC-1904, SOC-1507.
- **What it does:** A session can leave a short note that the learner keeps, and a note written about a concern goes to the safeguarding record instead.
- **Rules and edge cases:**
  - 1. The tutor may write one note of up to a stated length (`proposal`: 1000 characters) after a session, and the learner sees it in the app.
  - 2. The note is not a mark, a grade or a rating, and the app never turns it into a number.
  - 3. A note is visible to the learner, the tutor and support, and to no one else in the group the two may share.
  - 4. A safeguarding concern is not written in the session note; it goes through SOC-1504, and the note screen says so.
  - 5. The note can be corrected by the tutor within a stated period (`proposal`: 24 hours), and a correction keeps the earlier text visible to support, per SOC-1705.
  - 6. A learner can export their own notes, per LMS-136, and a note survives the tutor leaving the app.
  - 7. Notes are kept for a stated period (`proposal`: 180 days) and then deleted, per REL-604.
  - 8. A test writes a note, corrects it within the window, and asserts the learner sees the new text and support sees both.
- **Data:** a session note (`new`): request_id, author_id, text, created_at, superseded_by.
- **API and events:** `POST /api/tutoring/requests/:id/note`. Events: `tutoring.note.written` (`new`).
- **UI:** the note composer and the learner's note view.
- **Repo placement:** `packages/core/src/tutoring/notes.ts` (`new`).
- **Dependencies:** SOC-1904, SOC-1504, SOC-1705.
- **Acceptance:**
  - [ ] A note is text, never a score.
  - [ ] It is visible to the learner, the tutor and support only.
  - [ ] A concern goes to the safeguarding path, not the note.
  - [ ] A correction keeps the earlier text for support.
- **Test plan:** the correction-window test; a visibility-scope test; a concern-redirect test.
- **Sources:** our design; the safeguarding path is SOC-1504 and the retention rule is REL-604.
- **Baseline:** `[ ]` no note model.
- **Arabic and RTL:** The note view mirrors and the length counter uses the user's numerals.

### SOC-1906 A tutoring session and the group both people are in

- **Parent / sub-features:** SOC-1905, SOC-1608.
- **What it does:** When a learner and a tutor share a group, the session stays private and the group does not learn that it happened.
- **Rules and edge cases:**
  - 1. No session record appears in a group's message list or its activity, and no role in the group can list another member's sessions.
  - 2. A leader who is also a tutor sees only the sessions they tutored, through the same path as any tutor.
  - 3. A group's shared deck is not affected by a tutoring session, and a card discussed in a session is not added to the group deck by the app.
  - 4. The learner decides whether to mention a session in the group, and the app never posts it for them.
  - 5. A session note is never linked from a group message, and pasting one there is the learner's or tutor's own act.
  - 6. A group's moderation record does not reference tutoring sessions, per SOC-1807.
  - 7. The only cross-surface fact is the shared membership itself, which the group already shows.
  - 8. A test has a learner and a tutor in one group, completes a session, and asserts no group row references it.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/tutoring/requests.ts` (`new`).
- **Dependencies:** SOC-1905, SOC-1608.
- **Acceptance:**
  - [ ] No session appears in group activity.
  - [ ] A leader cannot list another member's sessions.
  - [ ] Nothing posts a session to a group.
  - [ ] The moderation record stays separate.
- **Test plan:** the shared-group isolation test; a leader-listing refusal test; a no-auto-post test.
- **Sources:** our design; the moderation record is SOC-1807.
- **Baseline:** `[ ]` no tutoring model to isolate.
- **Arabic and RTL:** Not applicable to the isolation rule; any group-facing text follows the group's own language rules.

### SOC-1907 What the app does not claim about a tutor

- **Parent / sub-features:** SOC-1901, SOC-1508.
- **What it does:** The file states what the product cannot vouch for, so a person does not read a listing as a background check.
- **Rules and edge cases:**
  - 1. The app does not verify identity, qualifications, subject knowledge or a criminal record, and the listing says so in the same place the tutor's own claims appear.
  - 2. The app does not know who is a minor, per SOC-1501, and the safeguarding limits stated there apply here without a second, softer wording.
  - 3. A tutor's session count is a count of sessions, not evidence of quality, and it is labelled as a count.
  - 4. There is no badge for a "verified" or "top" tutor, and no such word appears in the listing.
  - 5. There is no payment, no deposit and no fee, so no refund policy exists and none is implied.
  - 6. The app does not arbitrate a disagreement about what happened in a session beyond the record and the support path.
  - 7. The statement sits above the request action, not behind a link.
  - 8. A test asserts the words "verified", "top" and "background check" do not appear in the listing text, and a test asserts the statement is rendered before the request action.
- **Data:** none.
- **API and events:** none.
- **UI:** the statement on the listing and the request sheet.
- **Repo placement:** `apps/web/src/` (new work).
- **Dependencies:** SOC-1901, SOC-1508.
- **Acceptance:**
  - [ ] No verification is claimed.
  - [ ] The safeguarding limits are stated without softening.
  - [ ] No quality badge or wording exists.
  - [ ] The statement precedes the request action.
- **Test plan:** the forbidden-wording test; a statement-position test; a no-fee-fields test.
- **Sources:** SOC-1501, SOC-1508.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The statement is written in both languages and reads as plain sentences, not as a legal paragraph.

### SOC-1908 A tutor who stops taking requests

- **Parent / sub-features:** SOC-1907, SOC-1606.
- **What it does:** A tutor can stop, and the sessions already agreed either continue or are cancelled with a stated reason and a date.
- **Rules and edge cases:**
  - 1. A tutor can pause new requests without leaving, and the listing stops showing them while the pause lasts.
  - 2. A pause does not cancel accepted sessions, and the tutor is told how many are still ahead.
  - 3. Leaving the app with accepted sessions ahead requires cancelling them or keeping them, and the choice is stated with the dates.
  - 4. A learner whose session is cancelled by a departing tutor is told once, with the date, and is offered the tutor list rather than an empty screen.
  - 5. A tutor's profile is removed from search when they leave, and their session records remain visible to the learners they taught, per SOC-1905.
  - 6. A tutor's notes stay with the learner after the tutor leaves, and the tutor's name is shown as the alias they used.
  - 7. A suspension from SOC-1904 and a voluntary pause are different states, and the listing says nothing about which one applies.
  - 8. A test pauses a tutor with two accepted sessions and asserts both remain, and a test leaves with one accepted and asserts the learner is told once with the date.
- **Data:** `tutor_profiles.state` (`'active'`, `'paused'`, `'left'`) (`new`).
- **API and events:** `POST /api/tutors/me/pause`, `POST /api/tutors/me/leave`. Events: `tutor.paused`, `tutor.left` (`new`).
- **UI:** the pause and leave flows.
- **Repo placement:** `packages/core/src/tutoring/profile.ts` (`new`).
- **Dependencies:** SOC-1907, SOC-1606, SOC-1904.
- **Acceptance:**
  - [ ] A pause stops new requests and keeps accepted ones.
  - [ ] Leaving states the choice with dates.
  - [ ] A cancelled learner is told once and offered the list.
  - [ ] A pause and a suspension are not distinguishable in the listing.
- **Test plan:** the pause-with-two-sessions test; a leave-with-one-accepted test; a state-indistinguishability test.
- **Sources:** our design; the no-show suspension is SOC-1904.
- **Baseline:** `[ ]` no tutor state.
- **Arabic and RTL:** The flows mirror, and the date is shown in the reader's zone with the zone named.
