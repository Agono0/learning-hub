# 20.19 A message to a whole course

**Status:** reachable - `packages/core/src/courses/announcements.ts` exists and the import graph reaches it; `packages/core/tests/courses-exams-announcements.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on LMS-100..107 (course discussion), LMS-060..067 (publishing) and LMS-114 (teacher notifications). Grounded in `packages/core/src/notification-center/index.ts` (the 12 channel ids, 4 categories, the 6 `DELIVERY_DECISIONS` with their reasons, `DND_PRESETS` of one hour, three hours and until tomorrow morning, `nextDndUntil`, `dndRemainingMs`, `localDayBoundsIso`, and the `notificationLogEntrySchema` bounds of 200 characters for a title and 500 for a body), `packages/core/src/reminders/index.ts` (`isQuietHours`), and `packages/core/src/permissions/index.ts` (the notification permission ids). There is no announcement table in the repo; this file is new work and says so. An announcement is not the course discussion: the discussion is LMS-100..107 and stays where it is.

### LMS-192 An announcement, who may post it, and who it reaches

- **Parent / sub-features:** LMS-114, area 20. Children LMS-193 (not a chat), LMS-194 (delivery).
- **What it does:** A teacher can post one message to everyone enrolled in a course, and the screen states who will receive it before it is sent.
- **Rules and edge cases:**
  - 1. Only a teacher role on the course may post, per LMS-067, and a co-teacher may post unless their role excludes publishing.
  - 2. The composer states the recipient count before sending, counted from current enrolments rather than from a cached figure.
  - 3. A title is required and bounded at 200 characters, and the body at 500, matching the notification log bounds rather than inventing new ones.
  - 4. An announcement is posted to the course, not to a group, and no group in the app receives it.
  - 5. A learner who withdrew under LMS-144 is not counted and not sent to.
  - 6. An announcement posted to a course with no enrolments is refused with the count shown, rather than sent to nobody silently.
  - 7. The announcement appears on the course page for anyone who opens it later, not only in a notification that can be missed.
  - 8. A test posts with three enrolled and one withdrawn and asserts the count is three and the withdrawn learner receives nothing.
- **Data:** `course_announcements` (`new`): course_id, author_id, title, body, posted_at, withdrawn_at.
- **API and events:** `POST /api/courses/:id/announcements`. Events: `announcement.posted` (`new`).
- **UI:** the composer with the recipient count.
- **Repo placement:** `packages/core/src/courses/announcements.ts` (`new`).
- **Dependencies:** LMS-114, LMS-067, LMS-144.
- **Acceptance:**
  - [ ] Only a teacher role may post.
  - [ ] The recipient count is shown and current.
  - [ ] Title and body use the existing bounds.
  - [ ] A withdrawn learner is excluded.
- **Test plan:** the three-and-one test; a no-enrolment refusal test; a bounds test.
- **Sources:** `packages/core/src/notification-center/index.ts` (`notificationLogEntrySchema` bounds), LMS-067.
- **Baseline:** `[ ]` no announcement model.
- **Arabic and RTL:** The composer mirrors and the count uses the user's numerals.

### LMS-193 An announcement is not a conversation

- **Parent / sub-features:** LMS-192, LMS-100.
- **What it does:** An announcement has no reply box, and a learner who wants to ask something is sent to the course discussion instead.
- **Rules and edge cases:**
  - 1. An announcement carries no reply action, and no thread hangs off it.
  - 2. Each announcement shows one link to the course discussion, so the question has an obvious home.
  - 3. A learner's reaction to an announcement is not collected, and there is no like count.
  - 4. The discussion's own rules apply unchanged, per LMS-101..103, including who may answer and what moderation does.
  - 5. A teacher cannot turn an announcement into a discussion after posting, and a new discussion post is a separate act.
  - 6. An announcement is not searchable as discussion content, and the two lists stay separate, per LMS-107.
  - 7. A notification about an announcement links to the announcement, and a notification about a discussion reply links to the reply.
  - 8. A test posts an announcement and asserts no reply control is rendered and the discussion link is present.
- **Data:** none beyond LMS-192.
- **API and events:** none.
- **UI:** the announcement view.
- **Repo placement:** `packages/core/src/courses/announcements.ts` (`new`).
- **Dependencies:** LMS-192, LMS-100.
- **Acceptance:**
  - [ ] No reply action exists on an announcement.
  - [ ] One link to the discussion is shown.
  - [ ] No reaction or like is collected.
  - [ ] The two lists stay separate.
- **Test plan:** the no-reply-control test; a link-presence test; a search-separation test.
- **Sources:** LMS-100..107.
- **Baseline:** `[ ]` no announcement model.
- **Arabic and RTL:** The view mirrors; the link label reads as a sentence rather than a bare arrow.

### LMS-194 Delivery, quiet hours and a per-course level

- **Parent / sub-features:** LMS-192, SOC-1703.
- **What it does:** An announcement is delivered under the same rules as any other notification, and a learner can set a level per course.
- **Rules and edge cases:**
  - 1. Delivery uses the notification center's channel list and its `DELIVERY_DECISIONS`, with the reason recorded, rather than a separate send path.
  - 2. A learner can set a per-course level (`proposal`: all, important only, none) and a level of none means no notification while the announcement still appears on the course page.
  - 3. Quiet hours from `isQuietHours` hold an announcement until they end, and the held time is computed from the person's own day bounds, not the server's.
  - 4. A do-not-disturb preset of one hour, three hours or until tomorrow morning applies, and the announcement is delivered after it expires rather than dropped.
  - 5. The notification is sent once per learner, and a re-send is a separate action with its own count.
  - 6. The permission state is respected: without the notification permission, the announcement appears in the app and no push is attempted, per the permission ids.
  - 7. The delivery decision and its reason are written to the notification log, so a learner asking "why did I not get this" has an answer.
  - 8. A test sets quiet hours and asserts the delivery time is after the quiet window ends in the person's zone.
- **Data:** the existing notification log; a per-course level column (`new`).
- **API and events:** the notification center's send path. Events: `announcement.delivery.decided` (`new`).
- **UI:** the per-course level control.
- **Repo placement:** `packages/core/src/notification-center/` (exists) plus `packages/core/src/courses/announcements.ts` (`new`).
- **Dependencies:** LMS-192, SOC-1703.
- **Acceptance:**
  - [ ] Delivery goes through the notification center and records a reason.
  - [ ] A level of none suppresses the notification but not the page.
  - [ ] Quiet hours hold and then deliver.
  - [ ] A missing permission means in-app only, with no push attempt.
- **Test plan:** the quiet-hours test; a level-none test; a no-permission test.
- **Sources:** `packages/core/src/notification-center/index.ts` (`DELIVERY_DECISIONS`, `DND_PRESETS`, `localDayBoundsIso`), `packages/core/src/reminders/index.ts` (`isQuietHours`), `packages/core/src/permissions/index.ts`.
- **Baseline:** `[~]` the delivery machinery exists; no announcement feeds it.
- **Arabic and RTL:** The level control mirrors and the held-until time is shown in the person's format with the zone named.

### LMS-195 The notice that goes out when a course changes

- **Parent / sub-features:** LMS-194, LMS-065.
- **What it does:** The content-change notice from LMS-065 is delivered as an announcement, so a learner hears about a change in the same place as everything else about the course.
- **Rules and edge cases:**
  - 1. An unpublish, an archive or a material content change creates an announcement with a fixed title pattern and a body naming what changed.
  - 2. The notice is generated from the change record rather than typed by the teacher, so it cannot describe a different change than the one recorded.
  - 3. The notice states the learner impact in plain words: what they lose, what stays, and from when.
  - 4. A teacher can add one sentence to the generated body and cannot remove the generated part.
  - 5. The notice is not editable after posting, per LMS-196, and a correction is a second announcement.
  - 6. A change that affects no enrolled learner creates no announcement and says so in the change log instead.
  - 7. The notice goes to currently enrolled learners only, and a learner who joins after it does not receive it.
  - 8. A test makes a material change and asserts the announcement body matches the change record's fields.
- **Data:** none beyond LMS-192; the change record is LMS-167.
- **API and events:** the existing change path. Events: `announcement.generated` (`new`).
- **UI:** the announcement view, marked as generated.
- **Repo placement:** `packages/core/src/courses/announcements.ts` (`new`).
- **Dependencies:** LMS-194, LMS-065, LMS-167.
- **Acceptance:**
  - [ ] The notice is generated from the change record.
  - [ ] The teacher can add one sentence and remove none.
  - [ ] A no-impact change creates no announcement.
  - [ ] Only current enrolments receive it.
- **Test plan:** the generated-body test; a no-impact test; a late-joiner test.
- **Sources:** LMS-065, LMS-167.
- **Baseline:** `[ ]` no generated notice.
- **Arabic and RTL:** The generated body is written in both languages from the same fields, not translated after the fact.

### LMS-196 Withdrawing an announcement, and what learners see

- **Parent / sub-features:** LMS-195, LMS-192.
- **What it does:** A teacher can withdraw an announcement posted in error, and a learner sees that it was withdrawn rather than a message that quietly disappears.
- **Rules and edge cases:**
  - 1. Withdrawal is allowed within a stated window (`proposal`: 24 hours) and afterwards only by support, per REL-1507.
  - 2. A withdrawn announcement stays visible with a withdrawn line and its original time, and its body is removed.
  - 3. A notification already delivered is not recalled, and the app states that plainly rather than implying it can reach a phone and take it back.
  - 4. An edited announcement is not offered; a correction is a new announcement that references the earlier one.
  - 5. The withdrawal is recorded in the change log with who and when, per LMS-167.
  - 6. A learner who had not opened it sees the withdrawn line and no body, and a learner who had opened it sees the same thing.
  - 7. Withdrawal does not change any count already reported, and the count states that it was taken before withdrawal.
  - 8. A test withdraws an announcement and asserts the body is gone, the line remains, and a delivered notification is unchanged.
- **Data:** `course_announcements.withdrawn_at` (`new` column).
- **API and events:** `POST /api/courses/:id/announcements/:announcementId/withdraw`. Events: `announcement.withdrawn` (`new`).
- **UI:** the withdraw action and the withdrawn line.
- **Repo placement:** `packages/core/src/courses/announcements.ts` (`new`).
- **Dependencies:** LMS-195, LMS-167, REL-1507.
- **Acceptance:**
  - [ ] Withdrawal is time-boxed and then support-only.
  - [ ] The line remains and the body goes.
  - [ ] No notification recall is claimed.
  - [ ] The withdrawal is in the change log.
- **Test plan:** the withdrawn-line test; a delivered-notification test; a window-expiry test with a fake clock.
- **Sources:** LMS-167, REL-1507.
- **Baseline:** `[ ]` no withdrawal path.
- **Arabic and RTL:** The withdrawn line is one sentence in both languages and mirrors.

### LMS-197 What an announcement may not carry

- **Parent / sub-features:** LMS-196, LMS-053.
- **What it does:** An announcement cannot be used to single out a learner or to carry personal information, and the composer stops the common cases.
- **Rules and edge cases:**
  - 1. An announcement has no recipient picker, so it cannot be sent to a subset of learners.
  - 2. The composer warns, without blocking, when the body contains an email address or a phone number pattern.
  - 3. A mark, a grade or a submission status cannot be inserted into an announcement by a template, because no such field is offered.
  - 4. A learner's name is never inserted automatically, and a teacher typing a name does so deliberately.
  - 5. An announcement carries no attachment in this release, and a teacher who needs to share a file uses the course content instead, per LMS-072.
  - 6. A safeguarding concern is not posted in an announcement, and the composer states the route to the support path in one line.
  - 7. A draft is not saved and shown to anyone; an announcement is composed and posted in one act, or abandoned.
  - 8. A test asserts no template field can insert a mark, and a test asserts the composer warns on an email pattern.
- **Data:** none.
- **API and events:** none.
- **UI:** the composer's warning and its statement of the support route.
- **Repo placement:** `packages/core/src/courses/announcements.ts` (`new`).
- **Dependencies:** LMS-196, LMS-053.
- **Acceptance:**
  - [ ] No recipient subset exists.
  - [ ] No mark or grade can be inserted.
  - [ ] An email or phone pattern warns.
  - [ ] No attachment is carried.
- **Test plan:** the no-mark-template test; an email-pattern warning test; a no-attachment test.
- **Sources:** LMS-053 (what a teacher may see), LMS-072 (media rules).
- **Baseline:** `[ ]` no announcement model.
- **Arabic and RTL:** The warning text is written in both languages; an Arabic name in the body keeps its direction.

### LMS-198 A learner who does not want course announcements

- **Parent / sub-features:** LMS-194, LMS-197.
- **What it does:** A learner can turn a course's announcements down to nothing and still keep access to the course and its record.
- **Rules and edge cases:**
  - 1. The per-course level of none suppresses notification and leaves the announcement visible on the course page.
  - 2. Setting none does not withdraw the learner, change their progress or hide the course from their list.
  - 3. A generated notice about a material change, per LMS-195, is delivered even at level none, because it changes what the learner was promised; the exception is stated on the level control.
  - 4. A learner can set the level from the announcement itself and from course settings, and both write the same value.
  - 5. The level applies to announcements and not to discussion replies, which have their own setting, per LMS-104.
  - 6. A teacher is never told which learners set none, and no count of them appears anywhere.
  - 7. The setting takes effect for the next announcement and does not cancel one already delivered.
  - 8. A test sets none, posts a routine announcement and asserts no notification, then posts a material-change notice and asserts a notification with the exception reason.
- **Data:** a per-course notification level (`new`).
- **API and events:** `POST /api/courses/:id/notification-level`. Events: none.
- **UI:** the level control in course settings and on the announcement.
- **Repo placement:** `packages/core/src/courses/announcements.ts` (`new`) over the notification center.
- **Dependencies:** LMS-194, LMS-104.
- **Acceptance:**
  - [ ] Level none keeps the course and hides only the notification.
  - [ ] The material-change exception is stated.
  - [ ] Both entry points write the same value.
  - [ ] No teacher sees who chose none.
- **Test plan:** the routine-versus-material test; a both-entry-points test; a teacher-visibility test.
- **Sources:** `packages/core/src/notification-center/index.ts` (the categories), LMS-104.
- **Baseline:** `[ ]` no per-course level.
- **Arabic and RTL:** The control mirrors and the exception reads as one sentence in both languages.

### LMS-199 What is recorded about who read an announcement

- **Parent / sub-features:** LMS-198, SOC-1708.
- **What it does:** The file states what the app knows about reading an announcement, which is delivery and not reading, so no one is asked to prove they saw it.
- **Rules and edge cases:**
  - 1. The app records the delivery decision per learner, per LMS-194, and not an open or a read.
  - 2. No read receipt exists, and a teacher cannot see who opened an announcement, per SOC-1708's rule about read positions.
  - 3. The teacher sees the recipient count and the delivery outcome counts, and the screen labels them as delivery.
  - 4. A learner is never asked to confirm they read an announcement, and no acknowledgement button exists.
  - 5. A count of deliveries is not a count of readers, and any screen showing it says which it is.
  - 6. The announcement's own page shows the posted time and the withdrawal state, and nothing about viewers.
  - 7. The delivery records are kept for the notification log's period, per REL-604, and are deleted with it.
  - 8. A test asserts no read-receipt field exists on the announcement record and that the teacher's screen renders the word delivery rather than read.
- **Data:** the existing notification log only.
- **API and events:** none.
- **UI:** the teacher's counts, labelled as delivery.
- **Repo placement:** `packages/core/src/courses/announcements.ts` (`new`).
- **Dependencies:** LMS-198, SOC-1708.
- **Acceptance:**
  - [ ] Delivery is recorded and reading is not.
  - [ ] No read receipt and no acknowledgement button exists.
  - [ ] Counts are labelled as delivery.
  - [ ] The records expire with the notification log.
- **Test plan:** the no-read-field test; a label test; a retention test with a fake clock.
- **Sources:** SOC-1708 (read positions), `packages/core/src/notification-center/index.ts` (the log entry shape).
- **Baseline:** `[ ]` no announcement model.
- **Arabic and RTL:** The counts mirror and the label uses the user's numerals.
