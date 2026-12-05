# 21.15 Safeguarding in tutoring and peer help

**Status:** reachable - `packages/core/src/leagues/plausibility.ts` exists and the import graph reaches it; `packages/core/tests/tutoring-limits.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on SOC-401..408 and SOC-1101..1108. Grounded in what the repo does and does not have: there is no age, birth date or guardian column anywhere in `packages/db/src/schema.ts`, no safeguarding module in `packages/core/src`, and the tutoring surfaces carry no price and no payout (SOC-401, SOC-1103, SOC-1104). The plausibility module in `packages/core/src/leagues/plausibility.ts` is advisory only and states that it cannot control whether a human answered unaided, which is the honest limit this file repeats. Safeguarding here is design work with no code behind it, and every entry marks that.

### SOC-1501 A tutor session with a minor, when the app does not know who is a minor

- **Parent / sub-features:** SOC-407, area 21 tutoring. Children SOC-1502 (checks), SOC-1503 (guardian summary).
- **What it does:** The app states plainly that it does not currently know a person's age, and the safeguarding defaults apply to every session rather than to a guessed subset.
- **Rules and edge cases:**
  - 1. No age field exists in the repo today, so the app cannot identify a minor, and this entry states that on the tutoring surface rather than implying a check it does not do.
  - 2. The protective defaults apply to every tutoring session: no private contact outside the app (SOC-1506), a report control in the session (SOC-1504), and an immediate end control (SOC-1505).
  - 3. A stated age is optional, is stored as a year only, and is never displayed to another member.
  - 4. When a stated year makes a person a minor, the stricter rules in SOC-1502 apply and the person is told which rules changed.
  - 5. A person who states no year gets the protective defaults but is not treated as a minor in any record, and the app does not guess.
  - 6. A stated year can be corrected by the person, and a correction that removes minor status restores the standard rules on the next session.
  - 7. The tutoring surface carries one line stating that age is not verified, so nobody reads the defaults as a guarantee.
  - 8. A test asserts that no surface displays another member's age or year.
- **Data:** `profile_age` (`new`): user_id, birth_year, stated_at. Optional, year only.
- **API and events:** `PATCH /api/profile/age`. Events: `age.stated` (`new`), which carries no value.
- **UI:** one line on the tutoring surface, an optional field in profile settings.
- **Repo placement:** `packages/core/src/tutoring/safeguarding.ts` (`new`).
- **Dependencies:** SOC-407, SOC-401.
- **Acceptance:**
  - [ ] The surface states that age is not verified.
  - [ ] Protective defaults apply to every session.
  - [ ] No surface shows another member's year.
  - [ ] A person with no stated year is not recorded as a minor.
- **Test plan:** a payload test asserting no age on any member view; a defaults test with no year; a correction test.
- **Sources:** the absence of an age or guardian column is verified against `packages/db/src/schema.ts`; the tutoring rules are SOC-401..408.
- **Baseline:** `[ ]` no age field and no safeguarding defaults.
- **Arabic and RTL:** The line is written in plain language in both languages; the optional year field accepts Arabic-Indic digits and stores Western ones.

### SOC-1502 Who may be matched with a minor, and the checks stated as they are

- **Parent / sub-features:** SOC-1501, SOC-1102.
- **What it does:** When a person is known to be a minor, matching is limited to tutors who have completed the stated checks, and the app names the checks it actually performs.
- **Rules and edge cases:**
  - 1. The checks are listed exactly as performed: account standing, a stated identity confirmation, and an agreement to the safeguarding rules, with no claim of a background check the product does not run.
  - 2. A tutor who has not completed the listed checks cannot be matched with a known minor, and the refusal names the missing check.
  - 3. The check state is shown to the minor's session as a short line, and the tutor's documents are never shown to anyone.
  - 4. A check that expires stops new matches with minors and does not end sessions already booked; the tutor is told before the expiry.
  - 5. A tutor whose account is under a moderation action cannot be matched with a minor while the action is open.
  - 6. The minor or their guardian can refuse a particular tutor without giving a reason, and the refusal is not shown to the tutor.
  - 7. Group sessions with a known minor require a stated second adult present in the room, and the requirement is shown before joining.
  - 8. A test asserts that no matching path returns a tutor with an incomplete check for a known minor.
- **Data:** `tutor_checks` (`new`): tutor_id, kind, state, completed_at, expires_at; `minor_match_rules` (`new`): user_id, second_adult_required.
- **API and events:** `POST /api/tutoring/match`. Events: `match.refused.check` (`new`).
- **UI:** check line on the session, check list in the tutor's own settings.
- **Repo placement:** `packages/core/src/tutoring/minor-matching.ts` (`new`).
- **Dependencies:** SOC-1501, SOC-1102, SOC-505.
- **Acceptance:**
  - [x] The checks are named as performed and no unperformed check is claimed.
  - [ ] An incomplete check blocks a minor match and names the check.
  - [ ] An expired check stops new matches only.
  - [ ] No matching path bypasses the rule.
- **Test plan:** a matching matrix test over check states; an expiry test with a fake clock; a moderation-action test.
- **Sources:** our design; matching is SOC-1102 and moderation actions are SOC-505.
- **Arabic and RTL:** The check line is a short sentence in the interface language; the refusal mirrors and names the check in words.

### SOC-1503 A guardian summary of tutoring sessions

- **Parent / sub-features:** SOC-1501, SOC-1503 relates to LMS-055.
- **What it does:** A guardian can see a short factual summary of a minor's tutoring sessions, and the minor can see what the summary contains.
- **Rules and edge cases:**
  - 1. The summary states session dates, durations, the subject as titled, and whether the session ended early or was ended by the tutor, and nothing else.
  - 2. It never contains chat text, notes, answers or a judgement about the minor's ability.
  - 3. The guardian link is created by the account holder with a stated scope, and it can be revoked at any time.
  - 4. The minor sees the same summary and a line stating that it is shared with the named guardian.
  - 5. A guardian sees no other member's data and cannot message a tutor through the summary.
  - 6. The summary is a page and a periodic digest, and the digest frequency is chosen by the account holder.
  - 7. A session ended for a safeguarding reason shows only that it ended early, with no reason, and the reason stays in the moderation record.
  - 8. Revoking the guardian link stops the digest immediately and the page returns not-found.
- **Data:** `guardian_links` (`new`): id, minor_user_id, guardian_user_id, scope_json, created_at, revoked_at.
- **API and events:** `POST /api/guardian-links`, `DELETE /api/guardian-links/:id`, `GET /api/guardian/summary`. Events: `guardian.link.created`, `guardian.link.revoked` (`new`).
- **UI:** guardian summary page and a link manager in settings.
- **Repo placement:** `packages/core/src/tutoring/guardian.ts` (`new`).
- **Dependencies:** SOC-1501, LMS-055.
- **Acceptance:**
  - [ ] The summary contains only dates, durations, subject and end state.
  - [ ] The minor sees the same summary and knows it is shared.
  - [ ] Revoking stops the digest and 404s the page.
  - [ ] A safeguarding end shows no reason.
- **Test plan:** a payload test asserting no text fields; a revoke test; a digest-stop test.
- **Sources:** our design; the guardian report precedent is LMS-055 in folder 20.
- **Arabic and RTL:** The summary and the digest mirror; dates use the guardian's own format and the minor's name is shown as they chose it.

### SOC-1504 Reporting a safeguarding concern from inside a session

- **Parent / sub-features:** SOC-1501, SOC-501.
- **What it does:** A concern raised inside a session reaches a person quickly, is acknowledged, and is not handled by the person it concerns.
- **Rules and edge cases:**
  - 1. The report control is present in every session, for both sides, and it works without leaving the session.
  - 2. A safeguarding report is routed to a separate queue from ordinary moderation, and the queue has a stated response target (`proposal`: within 4 hours during stated hours).
  - 3. The report carries the session id, the accounts in the session and the reporter's account, and the reporter chooses whether to include the message text.
  - 4. The reporter receives an acknowledgement that a person has it, and is not told the outcome.
  - 5. A report naming the tutor is never assigned to that tutor, and a report naming a moderator is never assigned to that moderator.
  - 6. The session can continue or end at the reporter's choice, and ending it is one action (SOC-1505).
  - 7. The report is kept for the safeguarding retention window (`proposal`: 24 months), separate from ordinary moderation retention.
  - 8. A reporter cannot be identified to the reported person through any surface, and the session record shows only that a report was filed.
- **Data:** `safeguarding_reports` (`new`): id, session_id, reporter_id, subjects_json, include_text, filed_at, acknowledged_at, closed_at.
- **API and events:** `POST /api/safeguarding/reports`. Events: `safeguarding.filed`, `safeguarding.acknowledged` (`new`).
- **UI:** report control in the session, acknowledgement screen.
- **Repo placement:** `packages/core/src/tutoring/safeguarding-reports.ts` (`new`).
- **Dependencies:** SOC-1501, SOC-501, SOC-1505.
- **Acceptance:**
  - [ ] Safeguarding reports use a separate queue with a stated target.
  - [x] A report is never assigned to a subject of the report.
  - [ ] The reporter gets an acknowledgement and no outcome.
  - [ ] The reported person cannot learn who reported.
- **Test plan:** an assignment test over subject and moderator; an acknowledgement test; a visibility test on the session record.
- **Sources:** our design; the ordinary moderation queue is SOC-501 and the retention rule follows SOC-1507.
- **Arabic and RTL:** The control is a word, not an icon alone, and the form mirrors; the acknowledgement is one short sentence.

### SOC-1505 Ending a session immediately and what happens next

- **Parent / sub-features:** SOC-1504, SOC-1303.
- **What it does:** Either person can end a session at once, the other side is told only that it ended, and no explanation is required.
- **Rules and edge cases:**
  - 1. Ending is one action with no confirmation step beyond a single line stating that the session will end for both.
  - 2. The session ends for both sides immediately and the room closes; the other side sees that the session ended, not who ended it.
  - 3. Ending does not require a reason, and a reason is offered as optional text that goes to the moderation record only if a report is also filed.
  - 4. Ending a session never affects the ender's account standing, and no penalty is applied for ending often.
  - 5. A session ended by one side cannot be resumed by the other; a new session is a new room with a new id.
  - 6. The ended session keeps its factual record (times, participants, duration) for the retention window and no message text.
  - 7. An ended session does not trigger an automatic report, and the report control stays available on the ended-session page for a stated period (`proposal`: 7 days).
  - 8. A tutor who ends sessions repeatedly appears in a review list for the tutoring owner, with counts and no automatic action.
- **Data:** `tutoring_sessions` (`new`): id, room_id, started_at, ended_at, ended_by, end_state.
- **API and events:** `POST /api/tutoring/sessions/:id/end`. Events: `session.ended.by.participant` (`new`).
- **UI:** end control in the session, ended-session page with the report control.
- **Repo placement:** `packages/core/src/tutoring/session-end.ts` (`new`).
- **Dependencies:** SOC-1504, SOC-1303.
- **Acceptance:**
  - [ ] Ending closes the session for both sides at once.
  - [ ] The other side is not told who ended it.
  - [ ] No reason is required and no penalty applies.
  - [ ] The report control stays available after the end.
- **Test plan:** an end-propagation test; a no-reason test; a post-end report test with a fake clock.
- **Sources:** our design; in-room removal and its notice are SOC-1303.
- **Arabic and RTL:** The end control and the ended state mirror; the optional reason field keeps its own direction per paragraph.

### SOC-1506 No private contact outside the app

- **Parent / sub-features:** SOC-1501, SOC-1504.
- **What it does:** The app keeps tutoring contact inside the app, and it states that it cannot stop two people exchanging details, rather than pretending it can.
- **Rules and edge cases:**
  - 1. Messages between a tutor and a learner stay in the session and the app's messaging, and no surface shows either side's phone number or email address.
  - 2. The tutor's profile shows a display name and no contact field, and there is no setting to publish one.
  - 3. A message that contains a phone number or an email address is flagged in a known-minor session, and the sender sees a line explaining that contact stays in the app.
  - 4. The flag does not block the message in this release, because a block would be easy to evade and would create a false sense of protection; the flag is recorded.
  - 5. The app states on the session page that it cannot prevent two people from exchanging details elsewhere, and that statement is not softened into a promise.
  - 6. A flagged message is visible to the session's participants as normal, and the flag is visible to moderation only.
  - 7. A tutor who repeatedly sends contact details in minor sessions is surfaced to the safeguarding queue with counts.
  - 8. No feature in this release creates a group chat between a tutor and a minor outside a session.
- **Data:** `contact_flags` (`new`): message_id, session_id, kind, flagged_at.
- **API and events:** `POST /api/tutoring/messages`. Events: `contact.flagged` (`new`).
- **UI:** the contact line on the session page and the sender's explanation.
- **Repo placement:** `packages/core/src/tutoring/contact.ts` (`new`).
- **Dependencies:** SOC-1501, SOC-1504.
- **Acceptance:**
  - [ ] No surface shows a phone number or email for either side.
  - [ ] A contact detail in a minor session is flagged and recorded.
  - [ ] The page states the limit of what the app can prevent.
  - [ ] No tutor and minor group chat exists.
- **Test plan:** a profile payload test asserting no contact fields; a flag test on a phone number and an email; a copy test on the limit statement.
- **Sources:** our design; the honesty stance follows the advisory note in `packages/core/src/leagues/plausibility.ts`, which states it cannot control whether a human answered unaided.
- **Baseline:** `[ ]` no contact rule and no flag.
- **Arabic and RTL:** The limit statement is written in both languages rather than translated word for word; the flag line mirrors.

### SOC-1507 Who may read a safeguarding record, and for how long

- **Parent / sub-features:** SOC-1504, SOC-1507 relates to REL-1504.
- **What it does:** A safeguarding record is readable by a named small group, for a stated period, and every read is recorded.
- **Rules and edge cases:**
  - 1. The readable group is named on the record: the safeguarding queue owners and, when the record concerns a tutor, the tutoring owner.
  - 2. The record is not readable by a general moderator, a group owner or a tutor, and a request from those roles returns not-found.
  - 3. Every read of a record is logged with the actor and the time, and the log is visible to the same group.
  - 4. The retention window is stated (`proposal`: 24 months from the last action) and the record is deleted on it, with the deletion recorded.
  - 5. A record is never included in a data export of the reported person, and the reporter's own export includes only that they filed a report, not its content.
  - 6. A record can be closed with an outcome code from a fixed list, and the code is internal.
  - 7. A record cannot be edited; a correction is a new note with its own time and author.
  - 8. Account deletion of the reporter or the reported person does not delete the record inside its window; the identifier is replaced, and the record is deleted on the retention date.
- **Data:** `safeguarding_reports` (from SOC-1504) plus `safeguarding_reads` (`new`): report_id, actor_id, at.
- **API and events:** `GET /api/safeguarding/reports/:id`. Events: `safeguarding.read` (`new`).
- **UI:** queue list and record page for the named group only.
- **Repo placement:** `packages/core/src/tutoring/safeguarding-records.ts` (`new`).
- **Dependencies:** SOC-1504, REL-1504, REL-604.
- **Acceptance:**
  - [ ] Only the named group can read a record.
  - [ ] Every read is logged.
  - [ ] The record is deleted on the stated window.
  - [ ] Account deletion replaces the identifier and keeps the record inside its window.
- **Test plan:** a role access matrix test; a read-log test; a retention test with a fake clock.
- **Sources:** our design; privileged access review is REL-1504 and retention is REL-604.
- **Baseline:** `[ ]` no safeguarding record store.
- **Arabic and RTL:** The record page mirrors; the outcome code is shown as a translated label to the named group.

### SOC-1508 What this design cannot do, stated where it matters

- **Parent / sub-features:** SOC-1501, SOC-1507.
- **What it does:** The app lists its safeguarding limits in one place, in plain words, so nobody reads the design as a guarantee it cannot make.
- **Rules and edge cases:**
  - 1. The list states: age is not verified, identity confirmation is not a background check, contact cannot be prevented outside the app, and the app does not monitor sessions.
  - 2. It states that reports are read by people and that response times are targets, not guarantees.
  - 3. It states that a session is not recorded, so a report relies on what the reporter describes and what the record shows.
  - 4. The list is linked from every tutoring surface and from the report form.
  - 5. The list is written in the interface language and is not hidden behind a settings page.
  - 6. Each limit names what the app does instead, so the list is not only a set of disclaimers.
  - 7. The list is reviewed whenever a safeguarding feature ships, and the review is a checklist item on the change.
  - 8. A test asserts that every limit line has a matching "what the app does instead" line.
- **Data:** none.
- **API and events:** none.
- **UI:** limits page linked from the tutoring surfaces and the report form.
- **Repo placement:** `packages/core/src/tutoring/limits.ts` (`new`) holding the text keys.
- **Dependencies:** SOC-1501, SOC-1506.
- **Acceptance:**
  - [ ] The four limits are stated in plain words.
  - [ ] Every limit names what the app does instead.
  - [ ] The page is linked from every tutoring surface and the report form.
  - [ ] A test enforces the pairing.
- **Test plan:** a text-key pairing test; a link presence test on each surface.
- **Sources:** our design; the honesty stance matches the advisory language in `packages/core/src/leagues/plausibility.ts`.
- **Baseline:** `[ ]` no limits page.
- **Arabic and RTL:** The page is written in both languages by a person, not machine-translated, and mirrors; the link text is a full phrase.
