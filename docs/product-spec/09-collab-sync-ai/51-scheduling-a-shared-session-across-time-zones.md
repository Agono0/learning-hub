# 09.51 Scheduling a shared session across time zones

Repo facts checked at commit 37105ab against `apps/worker/src/study-room.ts`, `apps/worker/src/validation.ts` (`ROOM_MAX_PARTICIPANTS=50`), COL-082 (rooms and live sessions), COL-092 (daily cap and quiet hours), COL-164 (group study session). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

A group studies together at a set time. Members sit in different time zones and some cross a daylight change. These entries state how a session time is stored, shown and reminded.

### COL-540 One stored time

- **Parent / sub-features:** parent COL-164, children COL-540.1 to COL-540.3
- **What it does:** Fixes how a scheduled session time is stored.
- **Rules and edge cases:**
  1. The time is stored as an instant in UTC plus the creator's zone name.
  2. Each member sees it in their own zone, with the creator's zone shown as a second line when it differs.
  3. A session created for a repeating slot stores the zone and local time, so it stays at the same local time across a daylight change.
  4. A session time in the past is refused at creation.
  5. The zone name must be a valid IANA name; an unknown one is refused.
  6. A test asserts the two-zone display and the daylight case.
- **Data:** session rows (instant_utc, zone, repeat rule); no new table beyond sessions.
- **API and events:** `POST /api/sessions`; event `session.scheduled`.
- **UI:** a session card with local time and creator time.
- **Repo placement:** `packages/core/src/sessions/time.ts` (new).
- **Dependencies:** COL-164, COL-082.
- **Acceptance:**
  - [ ] Instant and zone are stored.
  - [ ] Members see their own zone.
  - [ ] Repeats hold local time across daylight changes.
  - [ ] Past times and bad zones are refused.
- **Test plan:** unit tests per rule; a daylight test.
- **Sources:** none external.
- **Baseline:** [ ] No scheduled session object exists.
- **Arabic and RTL:** Times follow the member's calendar and numeral setting; zone names are Arabic-ready.

### COL-541 A time that does not exist or exists twice

- **Parent / sub-features:** parent COL-540, children COL-541.1 to COL-541.2
- **What it does:** States what happens when a local time falls in a daylight gap or overlap.
- **Rules and edge cases:**
  1. A local time that does not exist (spring gap) moves to the first valid minute after it and the card says so.
  2. A local time that exists twice (autumn overlap) uses the first occurrence.
  3. A repeating session never skips or doubles; it follows rules 1 and 2 for that one date only.
  4. The creator sees the adjustment before saving.
  5. Members see the adjusted instant, not the requested one.
  6. A test asserts a gap date and an overlap date.
- **Data:** none.
- **API and events:** none.
- **UI:** an adjustment line on the session card.
- **Repo placement:** `packages/core/src/sessions/dst.ts` (new).
- **Dependencies:** COL-540.
- **Acceptance:**
  - [ ] Gap times move forward with a note.
  - [ ] Overlap times use the first occurrence.
  - [ ] Repeats never skip.
  - [ ] The creator sees the adjustment first.
- **Test plan:** unit tests with two real zone transitions.
- **Sources:** none external.
- **Baseline:** [ ] No daylight handling exists for sessions.
- **Arabic and RTL:** The adjustment line is Arabic-ready.

### COL-542 Replying to a session invite

- **Parent / sub-features:** parent COL-540, children COL-542.1 to COL-542.2
- **What it does:** States the member responses and what the host sees.
- **Rules and edge cases:**
  1. A member responds yes, no or maybe, and can change it until the session starts.
  2. The host sees counts and names for yes and maybe, and names for no.
  3. A response is not required, and no response is shown as no reply.
  4. A response after the session ended is refused.
  5. The room cap still applies at join time, not at reply time (COL-082).
  6. A test asserts the change rule and the cap at join.
- **Data:** response rows; no new table beyond that.
- **API and events:** `PUT /api/sessions/:id/response`; event `session.responded`.
- **UI:** three response buttons on the card.
- **Repo placement:** `packages/core/src/sessions/response.ts` (new).
- **Dependencies:** COL-540, COL-082.
- **Acceptance:**
  - [ ] Three responses work.
  - [ ] Changes are allowed until start.
  - [ ] No reply is its own state.
  - [ ] Replies do not reserve a seat.
- **Test plan:** unit tests per rule; a cap test.
- **Sources:** none external.
- **Baseline:** [ ] No response model exists.
- **Arabic and RTL:** Button labels are Arabic-ready.

### COL-543 Reminders for a session

- **Parent / sub-features:** parent COL-540, children COL-543.1 to COL-543.2
- **What it does:** States when members are reminded and how quiet hours apply.
- **Rules and edge cases:**
  1. A reminder goes 15 minutes before start to members who replied yes or maybe (proposal).
  2. Quiet hours hold the reminder unless it is within 15 minutes of start, in which case it is sent once (COL-092).
  3. A member in the room already gets no reminder.
  4. A rescheduled session cancels old reminders and sends one new reminder.
  5. A cancelled session sends one cancellation notice and no reminder.
  6. A test asserts the quiet-hours rule and the reschedule rule.
- **Data:** none.
- **API and events:** notification path; no new event.
- **UI:** none beyond the notification.
- **Repo placement:** `packages/core/src/sessions/reminders.ts` (new).
- **Dependencies:** COL-540, COL-092.
- **Acceptance:**
  - [ ] Reminders go to yes and maybe members.
  - [ ] Quiet hours apply with the near-start exception.
  - [ ] Reschedules replace reminders.
  - [ ] Cancels send one notice.
- **Test plan:** unit tests per rule; a quiet-hours test.
- **Sources:** none external; the 15-minute lead is our proposal.
- **Baseline:** [~] Quiet hours exist; no session reminder class exists.
- **Arabic and RTL:** Times use the member's numeral setting.

### COL-544 Rescheduling and cancelling

- **Parent / sub-features:** parent COL-540, children COL-544.1 to COL-544.2
- **What it does:** States who can change a session and what members are told.
- **Rules and edge cases:**
  1. The host or an owner can reschedule or cancel; other members cannot.
  2. A reschedule keeps responses as maybe and asks members to confirm.
  3. A cancel keeps the session visible as cancelled for 7 days (proposal).
  4. A session cannot be rescheduled after it started.
  5. Each change is recorded with the actor and old and new time (HIS-490 pattern).
  6. A test asserts the reset to maybe and the 7-day display.
- **Data:** none.
- **API and events:** `PATCH /api/sessions/:id`; event `session.changed`.
- **UI:** a reschedule action on the card.
- **Repo placement:** `packages/core/src/sessions/change.ts` (new).
- **Dependencies:** COL-540, COL-542, HIS-490.
- **Acceptance:**
  - [ ] Only host or owners change a session.
  - [ ] Responses reset to maybe.
  - [ ] Cancelled sessions stay visible 7 days.
  - [ ] Started sessions cannot move.
- **Test plan:** unit tests per rule; a started-session test.
- **Sources:** none external; the 7-day display is our proposal.
- **Baseline:** [ ] No change path exists.
- **Arabic and RTL:** The confirm prompt is Arabic-ready.

### COL-545 Sessions in a calendar file

- **Parent / sub-features:** parent COL-540, children COL-545.1 to COL-545.2
- **What it does:** States how a session leaves the product as a calendar entry.
- **Rules and edge cases:**
  1. A member can download one session as an .ics file with the UTC instant and a zone-aware repeat rule.
  2. The file holds the title, time and the join link, and no member names.
  3. The join link works only for members, so the file can be shared without opening the room to others.
  4. A rescheduled session's old file is not updated; the member downloads a new one and the card says so.
  5. A cancelled session offers no download.
  6. A test asserts the file fields and the no-names rule.
- **Data:** none.
- **API and events:** `GET /api/sessions/:id/ics`; no new event.
- **UI:** an add-to-calendar action on the card.
- **Repo placement:** `packages/core/src/sessions/ics.ts` (new).
- **Dependencies:** COL-540, COL-544.
- **Acceptance:**
  - [ ] The file holds title, time and link.
  - [ ] No names appear.
  - [ ] The link needs membership.
  - [ ] Cancelled sessions offer no file.
- **Test plan:** unit tests per rule; a file parse test.
- **Sources:** none external.
- **Baseline:** [ ] No calendar export exists.
- **Arabic and RTL:** The title keeps its own direction in the file.
