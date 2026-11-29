# 09.124 Pomodoro phases in rooms

Repo facts checked at commit 37105ab against apps/worker/src/study-room.ts (timer_toggle, isBreak, timerExpiresAt, pomodoroWorkMinutes, pomodoroBreakMinutes). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. Phase state persists with the room.

### COL-1270 Pomodoro phases in a room

- **Parent / sub-features:** parent COL-084, children COL-1270.1 to COL-1270.2
- **What it does:** States the work and break cycle the room already runs.
- **Rules and edge cases:**
  1. The room holds pomodoroWorkMinutes (default 25), pomodoroBreakMinutes (default 5), isBreak and timerExpiresAt.
  2. The `timer_toggle` message flips isBreak and sets timerExpiresAt to now plus the length of the new phase.
  3. The toggle handler checks no role today, so any participant can flip the phase.
  4. The timer does not flip itself at expiry; a client must send the toggle.
  5. Phase state persists with the room and survives a restart.
  6. A test asserts that a toggle sets timerExpiresAt to the new phase length.
- **Data:** existing room fields; no new migration.
- **API and events:** existing `timer_toggle` message.
- **UI:** a phase label and countdown.
- **Repo placement:** `apps/worker/src/study-room.ts` (new)
- **Dependencies:** COL-084
- **Acceptance:**
  - [ ] Fields as coded.
  - [ ] Toggle sets expiry.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] study-room.ts has the fields and the toggle; no role check and no automatic flip.
- **Arabic and RTL:** Countdown digits follow the locale.

### COL-1271 Phase length settings

- **Parent / sub-features:** parent COL-1270, children COL-1271.1 to COL-1271.2
- **What it does:** Bounds the lengths a host can set.
- **Rules and edge cases:**
  1. Work length is 5 to 90 minutes (proposal).
  2. Break length is 1 to 30 minutes (proposal).
  3. Lengths are whole minutes.
  4. Changing a length does not move the current expiry.
  5. The new length applies from the next phase.
  6. A test asserts that the current expiry is not moved.
- **Data:** none; fields exist.
- **API and events:** room message `timer_config`.
- **UI:** two number fields.
- **Repo placement:** `apps/worker/src/study-room.ts` (new)
- **Dependencies:** COL-1270
- **Acceptance:**
  - [ ] Bounds hold.
  - [ ] Next phase only.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] Defaults 25 and 5 exist; no bounds or config message.
- **Arabic and RTL:** Numbers follow the locale.

### COL-1272 Who can toggle

- **Parent / sub-features:** parent COL-1270, children COL-1272.1 to COL-1272.2
- **What it does:** Adds a role check to the toggle.
- **Rules and edge cases:**
  1. Only hosts and teachers can toggle by default (proposal).
  2. A host can allow everyone to toggle.
  3. A refused toggle returns a plain error to the sender only.
  4. Toggles are rate limited to 1 per 2 seconds per room (proposal).
  5. The room shows who toggled last.
  6. A test asserts that a non host is refused by default.
- **Data:** setting flag in room state.
- **API and events:** error code `timer_forbidden`.
- **UI:** a toggle permission setting.
- **Repo placement:** `apps/worker/src/study-room.ts` (new)
- **Dependencies:** COL-1270, COL-031
- **Acceptance:**
  - [ ] Default refuses.
  - [ ] Rate holds.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No role check exists today.
- **Arabic and RTL:** Setting label is translated.

### COL-1273 Automatic phase change

- **Parent / sub-features:** parent COL-1270, children COL-1273.1 to COL-1273.2
- **What it does:** Flips the phase on time without a client.
- **Rules and edge cases:**
  1. The server flips at timerExpiresAt using a durable alarm.
  2. A flip broadcasts one state message.
  3. A room with no participants does not flip.
  4. Flips stop after 8 hours without a participant (proposal).
  5. A missed alarm is recovered on the next message by comparing the clock.
  6. A test asserts that an empty room does not flip.
- **Data:** alarm time in storage.
- **API and events:** state broadcast.
- **UI:** none.
- **Repo placement:** `apps/worker/src/study-room.ts` (new)
- **Dependencies:** COL-1270
- **Acceptance:**
  - [ ] Flip on time.
  - [ ] Empty room idle.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No alarm exists in study-room.ts.
- **Arabic and RTL:** None.

### COL-1274 Phase end notice

- **Parent / sub-features:** parent COL-1270, children COL-1274.1 to COL-1274.2
- **What it does:** Tells people a phase ended.
- **Rules and edge cases:**
  1. A short sound and a banner show at the flip.
  2. Sound is off by default for young members.
  3. The banner says work or break and the next length.
  4. Reduced motion removes banner animation.
  5. Hidden tabs use a system notice if allowed.
  6. A test asserts that sound is off by default for young members.
- **Data:** none.
- **API and events:** none.
- **UI:** a banner and a sound toggle.
- **Repo placement:** `apps/web/src/study-room/phase-notice.ts` (new)
- **Dependencies:** COL-1270
- **Acceptance:**
  - [ ] Banner shows.
  - [ ] Sound default right.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No notice exists.
- **Arabic and RTL:** Banner text is translated.

### COL-1275 Clock drift in timers

- **Parent / sub-features:** parent COL-1270, children COL-1275.1 to COL-1275.2
- **What it does:** Keeps countdowns aligned.
- **Rules and edge cases:**
  1. Clients compute remaining time from timerExpiresAt and a server time offset.
  2. The offset is measured at join and every 5 minutes (proposal).
  3. A device clock off by minutes does not change the countdown.
  4. The countdown never shows below zero.
  5. The offset ignores samples with round trips over 2 seconds.
  6. A test asserts that remaining time is clamped at zero.
- **Data:** none.
- **API and events:** field `serverNow` on state messages.
- **UI:** a countdown.
- **Repo placement:** `apps/web/src/study-room/clock-offset.ts` (new)
- **Dependencies:** COL-1270
- **Acceptance:**
  - [ ] Offset applied.
  - [ ] Clamp holds.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] State messages carry no server time today.
- **Arabic and RTL:** Countdown digits follow the locale.
