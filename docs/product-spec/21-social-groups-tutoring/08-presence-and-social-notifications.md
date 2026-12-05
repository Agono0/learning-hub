# 21.8 Presence, invitations and social notifications

**Status:** reachable - `packages/core/src/leagues/invites.ts` exists and the import graph reaches it; `packages/core/tests/online-presence-room-code.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on SOC-101..708 and PLN-140..146. Grounded in `packages/core/src/online/index.ts` (room codes of six characters from an alphabet without 0, 1, I, L and O, the 500 character room message cap, the participant verified flag) and `packages/core/src/leagues/invites.ts` (invite lifetime 60 seconds to 7 days, 20 uses, 5 active, a 7 day tombstone, 1000 stored, digest only). Presence here means what the app states about who is around, and it is deliberately narrow.

### SOC-801 Presence: what the app says about who is here

- **Parent / sub-features:** area 21 rooms, SOC-303. Children SOC-802 (invites), SOC-805 (typing).
- **What it does:** In a room the app shows who is present, and presence is a live connection state, not a last seen timestamp that lingers for days.
- **Rules and edge cases:**
  - 1. Presence exists only inside a room, a duel or a raid, and there is no global online list and no last seen time on a profile.
  - 2. A participant is present while their connection is open, and the state is dropped within 60 seconds of the connection closing (`proposal`).
  - 3. The verified flag already on room participants is shown as a small mark with a label, and an unverified participant is shown plainly rather than hidden.
  - 4. Presence is not stored beyond the session, so there is no history of when a user was online.
  - 5. A user can appear as hidden in rooms, and a hidden user sees others while not being listed, and the setting says that trade in one line.
  - 6. Presence is never shown in a league, a guild list or a teacher report.
  - 7. The room shows the count of present people and the list, capped at 50 names with a count of the rest (`proposal`).
  - 8. A disconnect shows the participant as away rather than removing them mid-turn in a duel, so a duel does not end on a dropped connection.
- **Data:** presence lives in memory in the realtime layer; no table.
- **API and events:** realtime channel for the room; `GET /api/rooms/:id/participants`. Events: `room.presence_changed` (`new`).
- **UI:** participant strip on the room page.
- **Repo placement:** `packages/core/src/online/presence.ts` (`new`); realtime wiring where the room already connects.
- **Dependencies:** SOC-303, SOC-304, SOC-605.
- **Acceptance:**
  - [x] No last seen time exists on a profile.
  - [x] Presence drops within 60 seconds of a disconnect.
  - [x] A hidden user is not listed but sees others.
  - [x] Presence never appears in a league or a report.
- **Test plan:** a realtime test with a simulated disconnect; a test that no presence column exists in the schema; an API test that the league payload has no presence field.
- **Sources:** the verified flag and the room model are read from `packages/core/src/online/index.ts`.
- **Baseline:** `[~]` presence beats, the 60 second drop, the hidden setting and the capped strip exist; the verified mark and realtime wiring are `[ ]`.
- **Arabic and RTL:** Names in Arabic keep direction; the strip reads right to left; the count uses locale digits.

### SOC-802 Invitations with a stated lifetime

- **Parent / sub-features:** SOC-801, area 21 leagues. Children SOC-803 (room codes).
- **What it does:** A user invites someone to a room, a guild or a league with a link that expires, can be used a stated number of times, and can be revoked.
- **Rules and edge cases:**
  - 1. An invite carries a lifetime between 60 seconds and 7 days, 20 uses, 5 active invites per user, a 7 day tombstone after use and at most 1000 stored, matching `packages/core/src/leagues/invites.ts`.
  - 2. Only a digest of the invite token is stored, so a stolen database does not yield working links, as that file already does.
  - 3. The invite screen shows the expiry, the remaining uses and the target, and the copy action copies a link the user can paste anywhere.
  - 4. Revoking an invite kills it immediately and the screen says it cannot be restored.
  - 5. An expired or exhausted invite opens a page that says which of the two happened, rather than a generic error.
  - 6. An invite never grants a role beyond member, and a guild or league role is granted afterwards by its own rules.
  - 7. Accepting an invite requires the invitee to be signed in, and the pending invite survives the sign in.
  - 8. The invite is bound to its target: an invite for one room cannot be used for another even if the token is edited.
- **Data:** existing invite storage from `packages/core/src/leagues/invites.ts`; add a `target_kind` and `target_id` (`new` columns) if not present.
- **API and events:** `POST /api/invites`, `DELETE /api/invites/:id`, `POST /api/invites/accept`. Events: `invite.created`, `invite.accepted` (`new`).
- **UI:** invite sheet with expiry and uses.
- **Repo placement:** `packages/core/src/invites/index.ts` (`new`), reusing the league invite rules.
- **Dependencies:** SOC-303, SOC-101, SOC-801.
- **Acceptance:**
  - [ ] Lifetime and use limits match the existing invite constants.
  - [ ] Only a digest is stored.
  - [ ] An expired invite says it expired, an exhausted one says it was used up.
  - [ ] An invite cannot be used for a different target.
- **Test plan:** unit tests for expiry, exhaustion and revocation; a schema test that no plain token column exists; a test that a retargeted token is refused.
- **Sources:** every limit is read from `packages/core/src/leagues/invites.ts` in the repo.
- **Baseline:** `[~]` league invites exist with these rules; generalising them to rooms and guilds is `[ ]`.
- **Arabic and RTL:** The invite sheet reads right to left; the link is copied as is and stays left to right; expiry time uses locale digits.

### SOC-803 Room codes a person can read out loud

- **Parent / sub-features:** SOC-802, SOC-303. Children SOC-804.
- **What it does:** A room can be joined by typing a short code, and the code avoids characters people confuse when reading aloud.
- **Rules and edge cases:**
  - 1. The code is six characters from the alphabet already in `packages/core/src/online/index.ts`, which omits 0, 1, I, L and O.
  - 2. Entry is case insensitive and ignores spaces and hyphens, so a spoken code works when typed badly.
  - 3. A code is unique among live rooms, and a collision is retried rather than overwritten.
  - 4. A code expires with its room and is never reused for a new room for 24 hours (`proposal`), so an old link does not open a stranger's room.
  - 5. A wrong code says the room was not found and does not say whether a room once existed.
  - 6. Five wrong attempts from one user in a minute are rate limited with a stated wait.
  - 7. Joining by code still respects the room's join rule, so a code does not bypass a closed room.
  - 8. The code is shown large on the room screen with a copy action, because the common case is reading it out.
- **Data:** `rooms.code` exists in the room model; add a `code_released_at` (`new` column) for the reuse window.
- **API and events:** `POST /api/rooms/join-by-code`. Events: none new.
- **UI:** join by code screen and the code block on the room page.
- **Repo placement:** `packages/core/src/online/room-code.ts` (`new`, generation and normalisation with tests).
- **Dependencies:** SOC-303, SOC-802.
- **Acceptance:**
  - [x] No generated code contains 0, 1, I, L or O.
  - [x] A code typed in lower case or with spaces joins the room.
  - [x] A released code is not reused for 24 hours.
  - [x] A wrong code does not reveal whether a room existed.
- **Test plan:** a generation test over many samples asserting the alphabet; a normalisation test for case, spaces and hyphens; a test for the reuse window and the rate limit.
- **Sources:** the alphabet and code length are read from `packages/core/src/online/index.ts`.
- **Baseline:** `[~]` code generation, normalisation, the 24 hour reuse window and the five-a-minute wait exist; the room page's large code block and copy action are `[ ]`.
- **Arabic and RTL:** The code is shown in Latin characters left to right inside an Arabic page, and the label around it is translated.

### SOC-804 Who may join a room, and what a closed room means

- **Parent / sub-features:** SOC-803. Children SOC-805.
- **What it does:** A room is open, invite only or closed, and the setting decides what a code does and what a stranger sees.
- **Rules and edge cases:**
  - 1. Open means any signed in user with the code joins; invite only means the code works only for someone holding an invite; closed means no new joins and the host must reopen.
  - 2. The host can change the rule at any time, and existing participants stay.
  - 3. A closed room reached by code says the room is closed, without showing its name or participants.
  - 4. The host can remove a participant, and the removal is immediate and recorded in the room log without a public reason.
  - 5. A removed participant cannot rejoin while the room is closed to them, and the block lasts for the room's life.
  - 6. The room cap is 50 participants (`proposal`), and the host is told the cap when creating it.
  - 7. A room with no host present after 30 minutes of inactivity closes itself, so an abandoned room does not stay joinable.
  - 8. Join and leave events are recorded with a time and no message content.
- **Data:** `rooms.join_rule` (`new` column), `room_bans` (`new`): room_id, user_id, created_at.
- **API and events:** `PATCH /api/rooms/:id/rule`, `POST /api/rooms/:id/remove`. Events: `room.participant_removed` (`new`).
- **UI:** room settings for the host.
- **Repo placement:** `packages/core/src/online/join-rules.ts` (`new`).
- **Dependencies:** SOC-303, SOC-501, SOC-803.
- **Acceptance:**
  - [ ] Each join rule behaves as stated for a code holder.
  - [ ] A closed room does not reveal its name to a stranger.
  - [ ] A removed participant cannot rejoin.
  - [ ] An idle room closes after 30 minutes.
- **Test plan:** a matrix test of join rule against holder type; a test that the stranger payload has no name; a fake clock test for the idle close.
- **Sources:** our design; the room model and the 500 character message cap are read from `packages/core/src/online/index.ts`.
- **Baseline:** `[~]` rooms exist; join rules, bans and idle close are `[ ]`.
- **Arabic and RTL:** Room settings read right to left; the closed notice is translated; the room log times use locale digits.

### SOC-805 Typing and message notices inside a room

- **Parent / sub-features:** SOC-801, SOC-804. Children SOC-806 (digest).
- **What it does:** A room shows who is typing and notifies participants of new messages, and both are bounded so a busy room does not become a notification firehose.
- **Rules and edge cases:**
  - 1. A typing state is shown for at most 5 seconds after the last keystroke and is never stored.
  - 2. Messages are capped at 500 characters, the limit already in `packages/core/src/online/index.ts`, and the composer shows the remaining count near the cap.
  - 3. A message notification is sent only when the participant is not looking at the room, and never to the sender.
  - 4. Repeats within 30 seconds are batched into one notice with a count, matching SOC-708.
  - 5. Quiet hours hold room notices, and the room itself keeps receiving messages.
  - 6. Typing indicators are off when the room is set to focus mode, and the setting is per room.
  - 7. A message that fails the safety filter is refused to the sender with the reason, and no one else sees it.
  - 8. Notices carry the room name and no message text, so a lock screen does not show content.
- **Data:** none new; room messages already exist.
- **API and events:** realtime typing channel; `room.message_sent` already exists.
- **UI:** composer with a character count and a typing row.
- **Repo placement:** `packages/core/src/online/room-notices.ts` (`new`).
- **Dependencies:** SOC-303, SOC-501, SOC-708, PLN-142.
- **Acceptance:**
  - [ ] Typing state expires after 5 seconds.
  - [ ] The 500 character cap is enforced on the server.
  - [ ] A notice carries the room name and no message text.
  - [ ] Repeats within 30 seconds are batched.
- **Test plan:** unit tests for the cap and the batching; a test that the notice payload has no message body; a test that a blocked message reaches nobody.
- **Sources:** the 500 character cap and `filterContentSafety` are read from `packages/core/src/online/index.ts`; quiet hours restated from PLN-142.
- **Baseline:** `[~]` room messages and the safety filter exist; typing, batching and the notice shape are `[ ]`.
- **Arabic and RTL:** The composer reads right to left with the count on the trailing side; mixed direction messages render per line; the notice is translated.

### SOC-806 A weekly digest instead of a stream

- **Parent / sub-features:** SOC-805, SOC-708. Children SOC-807.
- **What it does:** A user can receive one weekly summary of social activity instead of individual notices, and the digest says what it left out.
- **Rules and edge cases:**
  - 1. The digest goes out once a week at a time the user picks, and it is off unless the user turns it on.
  - 2. It covers the same kinds as SOC-708 plus study totals, and each line is a count with one example, not a list of every event.
  - 3. It says how many notices it replaced, so the user can see what the setting costs.
  - 4. Turning the digest on turns the individual notices of those kinds off, and the screen says so before saving.
  - 5. A week with nothing to report sends no digest rather than an empty one.
  - 6. The digest carries no card text and no other user's private data.
  - 7. It is delivered in app and, if the user chose, by email through the app's own sender; no third party mailing service is used.
  - 8. A digest that fails to send is retried once and then dropped, and the notice centre still has the underlying items.
- **Data:** `digest_settings` (`new`): user_id, enabled, weekday, hour, channel.
- **API and events:** `PATCH /api/notifications/digest`. Events: `digest.sent` (`new`).
- **UI:** digest section in notification settings.
- **Repo placement:** `packages/core/src/notifications/digest.ts` (`new`), job in `apps/worker/src/digest.ts` (`new`).
- **Dependencies:** SOC-708, PLN-142, REL-401.
- **Acceptance:**
  - [ ] The digest is off by default.
  - [ ] It states how many notices it replaced.
  - [ ] An empty week sends nothing.
  - [ ] The digest carries no card text.
- **Test plan:** unit tests for the selection and the replaced count; a test that an empty week produces no job; a test that the payload has no card body.
- **Sources:** our design; the digest idea is compared with `../research/sunsama-inventory-01-planning.md` (product pages, not tested).
- **Baseline:** `[ ]` no digest exists.
- **Arabic and RTL:** The digest follows the user's language; counts use locale digits; the weekday picker starts on the user's week start from CAL-001.

### SOC-807 Muting one thread without muting the category

- **Parent / sub-features:** SOC-806. Children SOC-808.
- **What it does:** A user can mute one room, guild or person without turning off the whole category, and the mute says when it ends.
- **Rules and edge cases:**
  - 1. A mute is per target and per kind, so muting a room's messages does not mute an invite from it.
  - 2. A mute can be for 1 hour, 8 hours, 1 day, 1 week or until turned off, and the current state is shown on the target's page.
  - 3. A muted target still delivers mentions from a host, because a host needs a way to reach the room.
  - 4. Muting a person hides their notices and does not hide their messages in a room both are in.
  - 5. The mute list is one screen with a remove action per row.
  - 6. An expired mute disappears from the list on its own.
  - 7. A mute never blocks a safety notice, an account notice or a support reply.
  - 8. Mutes are per user and never visible to the muted person.
- **Data:** `mutes` (`new`): user_id, target_kind, target_id, kind, until, created_at.
- **API and events:** `POST /api/mutes`, `DELETE /api/mutes/:id`. Events: none.
- **UI:** mute action on the room, guild and profile pages; a mute list in settings.
- **Repo placement:** `packages/core/src/notifications/mutes.ts` (`new`).
- **Dependencies:** SOC-708, SOC-806, REL-503.
- **Acceptance:**
  - [ ] A mute applies to one target and one kind.
  - [ ] A host mention still arrives in a muted room.
  - [ ] Safety and account notices are never muted.
  - [ ] The muted person cannot see the mute.
- **Test plan:** unit tests for target and kind matching; a test that a host mention passes a mute; a test that a safety notice passes every mute.
- **Sources:** our design; the mute idea is compared with `../research/ticktick-inventory-01-task-workflow.md` (official docs, not tested).
- **Baseline:** `[ ]` no mute exists.
- **Arabic and RTL:** The mute list reads right to left; durations are translated; the target name keeps its direction.

### SOC-808 Notification settings a user can actually reason about

- **Parent / sub-features:** SOC-807, SOC-708. Children none.
- **What it does:** All social notification settings sit on one screen, each states what it controls in one line, and the screen shows what the current settings mean in a single sentence.
- **Rules and edge cases:**
  - 1. The screen lists each category with its state, and no setting is buried behind a second level.
  - 2. Each row has a one line description that names an example event, not a category name alone.
  - 3. A summary line at the top says what the user will and will not be told, built from the current values.
  - 4. Changing a setting saves immediately with an undo for 10 seconds (`proposal`), so a mis-tap is recoverable.
  - 5. A change that would silence a safety notice is refused with the reason.
  - 6. The screen states that quiet hours apply to everything except safety and account notices.
  - 7. The settings are per account, not per device, except the digest channel.
  - 8. Every change is recorded with the setting and the value, and the record keeps no content.
- **Data:** `notification_settings` (`new`): user_id, category, enabled, quiet_hours_start, quiet_hours_end, updated_at.
- **API and events:** `GET /api/notifications/settings`, `PATCH /api/notifications/settings`. Events: none.
- **UI:** `apps/web/app/settings/notifications/page.tsx` (`new`).
- **Repo placement:** `packages/core/src/notifications/settings.ts` (`new`).
- **Dependencies:** SOC-806, SOC-807, PLN-142.
- **Acceptance:**
  - [ ] Every category appears on one screen with a one line description.
  - [ ] The summary line matches the current values.
  - [ ] Silencing a safety notice is refused.
  - [ ] A change is undoable for 10 seconds.
- **Test plan:** unit tests for the summary builder and the refusal; a UI test for the undo window with a fake clock; a test that settings are read per account.
- **Sources:** our design; the settings shape follows PLN-142 and SOC-708 in this spec.
- **Baseline:** `[ ]` no settings screen exists.
- **Arabic and RTL:** The screen reads right to left; each description is translated; quiet hours use locale digits and the user's clock format.
