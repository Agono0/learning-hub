# 08.29 Ambient focus: interruption and resume

**Status:** reachable - `apps/web/app/focus/page.tsx` exists and the import graph reaches it; `packages/core/tests/focus-interruption.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/app/focus/page.tsx`, `apps/web/src/lib/audio-engine.ts` and `packages/core/src/focus-lock/battery.ts`. Everything below is our design unless a Sources line says otherwise.

### AMB-2900 A session survives the app being closed

- **Parent / sub-features:** child of AMB-1600, children AMB-2900.1 (state), AMB-2900.2 (restore), AMB-2900.3 (limits)
- **What it does:** Keeps a session's state on disk so closing the app or the tab does not lose the session, and reopening offers to continue it.
- **Rules and edge cases:**
  - 1. State is written every 15 seconds and on every pause, resume, break and scene change.
  - 2. Reopening within 12 hours offers to continue the session from the last recorded moment, with the elapsed gap named.
  - 3. Reopening after 12 hours closes the session at the last recorded moment and records it as ended by closing.
  - 4. Continuing never counts the closed time as session time; the gap is recorded as away time.
  - 5. A session restored with a scene that no longer exists falls back to the default scene with a note.
  - 6. The offer to continue is dismissible, and dismissing ends the session without deleting its record.
  - 7. A session restored after a crash is marked in its record as restored, so a reader of the record is not misled.
- **Data:** local session state with timestamps.
- **API and events:** none.
- **UI:** a continue offer on reopen.
- **Repo placement:** focus page, session state.
- **Dependencies:** AMB-1600, AMB-2300.
- **Acceptance:**
  - [ ] Written every 15 seconds and on every state change.
  - [ ] 12 hour window for continuing.
  - [ ] Gap never counted as session time.
  - [ ] Restored sessions marked.
- **Test plan:** failure test (kill the app mid session and reopen), time travel test (reopen after 13 hours).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus/interruption.ts` already held the fifteen second state write, the twelve hour continue window and the close decision; `packages/core/src/focus/resume/restore-notes.ts` adds the restored mark, the default scene fallback with its note, the dismissed continue offer that keeps the record and the rule that closed time is away time; the focus page persistence is not built.
- **Arabic and RTL:** The continue offer is translated; the gap duration uses locale digits.

### AMB-2901 Interruptions the app can see

- **Parent / sub-features:** child of AMB-2900, children AMB-2901.1 (signals), AMB-2901.2 (response), AMB-2901.3 (limits)
- **What it does:** Pauses politely when the device or the browser says something happened, such as a call, a tab losing focus or audio being taken by another app.
- **Rules and edge cases:**
  - 1. The app reacts to: the tab becoming hidden, the audio context being interrupted, the device reporting a call, and the screen locking.
  - 2. On an interruption the session pauses, the timer stops and audio fades out over 400 ms.
  - 3. The app never tries to resume audio by itself after an interruption; it waits for the user or for the interruption to clearly end.
  - 4. When the interruption ends, a resume prompt appears once, with the time that passed named.
  - 5. A screen lock is treated as an interruption, and the session pauses rather than running in the background.
  - 6. The app never reads call contents, contacts or notifications; it only reacts to the interruption signal the platform provides.
  - 7. An interruption shorter than 3 seconds is resumed automatically with no prompt, so a glance away is not a dialogue.
- **Data:** interruption events with type and duration.
- **API and events:** none.
- **UI:** a resume prompt after a longer interruption.
- **Repo placement:** focus page, audio engine.
- **Dependencies:** AMB-2900, AMB-2000.
- **Acceptance:**
  - [ ] Four interruption signals.
  - [ ] Pause and fade out.
  - [ ] Never auto resumes audio.
  - [ ] Under 3 seconds resumes silently.
- **Test plan:** manual script (lock the screen, take a call), unit (short interruption path).
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/focus/interruption.ts` already held the auto-resume under three seconds, the stale break threshold and the decision to offer a resume; the 400 ms audio fade and the resume prompt itself are not built.
- **Arabic and RTL:** The resume prompt is translated; the elapsed time uses locale digits.

### AMB-2902 Resuming on a different device

- **Parent / sub-features:** child of AMB-2900, children AMB-2902.1 (handoff), AMB-2902.2 (state), AMB-2902.3 (limits)
- **What it does:** Lets a session continue on another device the user is signed in on, with the timer position carried and the scene and sound kept local to the new device.
- **Rules and edge cases:**
  - 1. A running session appears as resumable on another signed in device within 15 seconds of the last state write.
  - 2. Resuming elsewhere stops the session on the first device, which shows a short note that it moved.
  - 3. Only the timer position, the subject and the break rhythm carry; scene, soundscape and volume come from the new device's own profiles (AMB-2402).
  - 4. Break settings that differ are reconciled by taking the new device's settings for the rest of the session, and the change is stated once.
  - 5. A session cannot run on two devices at once; resuming elsewhere is a move, not a copy.
  - 6. Session state sync is small and frequent, so a move never loses more than 15 seconds.
  - 7. Moving a session never moves its notes; notes stay with the device that wrote them until they sync (AMB-2604).
- **Data:** session state document, device id.
- **API and events:** session moved event.
- **UI:** a resumable session entry on the other device.
- **Repo placement:** session state, sync.
- **Dependencies:** AMB-2900, AMB-2402.
- **Acceptance:**
  - [ ] Appears within 15 seconds.
  - [ ] Move stops the first device.
  - [ ] Scene and sound stay local.
  - [ ] Never runs on two devices.
- **Test plan:** manual script (two signed in devices), unit (single owner enforcement).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus/resume/device-move.ts` holds the fifteen second move window, the carried position, subject and break rhythm, the scene and sound kept local, the first device stopped with its note, the new device's break settings with a single note, one device running and the notes staying where they were written; the sync transport is not built.
- **Arabic and RTL:** The moved note is translated; the resumable entry mirrors.

### AMB-2903 Interruption during a break

- **Parent / sub-features:** child of AMB-2900, children AMB-2903.1 (state), AMB-2903.2 (counting), AMB-2903.3 (limits)
- **What it does:** Decides what happens when the app is interrupted while the user is already on a break, so break time is not inflated by a closed app.
- **Rules and edge cases:**
  - 1. An interruption during a break keeps the break state and pauses the break countdown.
  - 2. Time while interrupted counts as away time, not break time, and the two are recorded separately.
  - 3. Resuming after a long interruption during a break ends the break and returns to work, rather than resuming a break that is stale.
  - 4. The threshold for ending a stale break is 10 minutes of interruption.
  - 5. Ending a stale break shows the work timer at its pre break position, ready to resume.
  - 6. A break interrupted by the app closing entirely is closed at the last recorded moment (AMB-2504 rule 5).
  - 7. Break time never exceeds the break length chosen, whatever happens during it.
- **Data:** break intervals, away intervals.
- **API and events:** none.
- **UI:** a note when a stale break ended.
- **Repo placement:** session state, break handling.
- **Dependencies:** AMB-2900, AMB-2504.
- **Acceptance:**
  - [ ] Break pauses on interruption.
  - [ ] Away time separate from break time.
  - [ ] Stale break ends after 10 minutes.
  - [ ] Break length never exceeded.
- **Test plan:** unit (interval accounting), manual script (interrupt during a break).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus/resume/break-away.ts` holds the held break countdown, away time kept apart from break time, the ten minute stale break that returns to work, the work position restored, the break closed at the last recorded moment and the break never outrunning its chosen length; `focus/interruption.ts` already held the stale break threshold.
- **Arabic and RTL:** The note is translated; durations locale formatted.

### AMB-2904 Interruption in a room

- **Parent / sub-features:** child of AMB-2900, children AMB-2904.1 (visibility), AMB-2904.2 (return), AMB-2904.3 (limits)
- **What it does:** Keeps an interruption private in a room, so dropping out for a call does not look like leaving and does not disturb anyone else's session.
- **Rules and edge cases:**
  - 1. An interrupted participant shows as paused in the room only if the participant chose to show presence, and never with a reason.
  - 2. The room session keeps running for everyone else, unchanged.
  - 3. Returning after an interruption rejoins the room session at the current position, not at the participant's paused position.
  - 4. A participant away longer than 30 minutes is removed from the room with a neutral note, and their session continues locally if they resume it.
  - 5. The room never tells anyone why a participant paused or left.
  - 6. The room host cannot resume anyone else's session.
  - 7. Nothing about an interruption is sent to the room service beyond a presence state.
- **Data:** presence state per participant.
- **API and events:** presence change.
- **UI:** a presence indicator in the room.
- **Repo placement:** room client, focus page.
- **Dependencies:** AMB-2900, AMB-1200.
- **Acceptance:**
  - [ ] Presence only, no reason.
  - [ ] Room unaffected.
  - [ ] Return rejoins at the current position.
  - [ ] 30 minute removal with a neutral note.
- **Test plan:** manual script (two devices, one interrupted), payload inspection (presence only).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus/resume/room-presence.ts` holds presence shown only when the participant shares it with no reason, the room untouched for everyone else, the rejoin at the room position, the thirty minute removal with a neutral note, no host resuming another session and a payload of presence only; the room client is not built.
- **Arabic and RTL:** Presence labels translated; the indicator mirrors.

### AMB-2905 What is recorded about an interruption

- **Parent / sub-features:** child of AMB-2900, children AMB-2905.1 (record), AMB-2905.2 (privacy), AMB-2905.3 (retention)
- **What it does:** Records that a session was interrupted and for how long, without recording what the user was doing instead.
- **Rules and edge cases:**
  - 1. The session record keeps interruption count, total away time and the longest interruption, with no type.
  - 2. The interruption type is kept only in local diagnostics for 24 hours and never synced.
  - 3. No record includes a call, a contact, an app name or a notification.
  - 4. Away time appears in the session record as time, never as a score or a deduction.
  - 5. A record restored after a crash notes the restore, without a cause (AMB-2900 rule 7).
  - 6. Interruption records are deleted with the session record (AMB-900 retention rules).
  - 7. A test asserts the session record schema has no interruption type field.
- **Data:** interruption counts and durations.
- **API and events:** none.
- **UI:** away time shown in the session record.
- **Repo placement:** session records.
- **Dependencies:** AMB-2900, AMB-900.
- **Acceptance:**
  - [ ] Count, total and longest only.
  - [ ] Type never synced.
  - [ ] No app, contact or call data.
  - [ ] Schema test enforces no type field.
- **Test plan:** unit (schema test), integration (record contents after an interruption).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus/resume/interruption-record.ts` holds the count, total and longest only, the absence of any type, app, contact or call field, the twenty four hour local-only type, away time framed as time, and the record going with the session; `focus/interruption.ts` already kept the type out of anything synced.
- **Arabic and RTL:** The record labels are translated; durations use locale digits.

### AMB-2906 Interruptions the user does not want handled

- **Parent / sub-features:** child of AMB-2900, children AMB-2906.1 (off), AMB-2906.2 (silent), AMB-2906.3 (limits)
- **What it does:** Lets a user turn off automatic pausing, for a session that must keep counting while they look away, without pretending the app can tell what happened.
- **Rules and edge cases:**
  - 1. Automatic pause on interruption can be turned off per session, and the setting is shown on the start screen summary (AMB-2700).
  - 2. With automatic pause off, the session keeps running and the record marks that interruptions were not tracked.
  - 3. With it off, audio still pauses when the platform interrupts the audio context, because that is outside the app's control.
  - 4. The setting is never sticky across sessions without the user choosing it as the mode default.
  - 5. The app does not claim that a session with interruptions off is more accurate or more honest.
  - 6. A strict focus lock block keeps automatic pause on and does not offer the setting, since the block enforces the pause itself (AMB-1302).
  - 7. Turning it off is recorded in the session record as a note, not as a warning.
- **Data:** per session automatic pause flag.
- **API and events:** none.
- **UI:** a toggle on the start screen summary.
- **Repo placement:** focus page, session state.
- **Dependencies:** AMB-2900, AMB-2700.
- **Acceptance:**
  - [ ] Per session toggle, visible on the summary.
  - [ ] Record marks interruptions untracked.
  - [ ] Audio still obeys the platform.
  - [ ] Never sticky unless chosen as a default.
- **Test plan:** unit (flag persistence), manual script (turn off and lock the screen).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus/resume/restore-notes.ts` holds the note that interruptions were not tracked and the rule that a strict focus lock block keeps automatic pause and offers no setting; `SessionDraft.autoPause` in `focus/session.ts` already carried the per session setting; the start screen toggle is not built.
- **Arabic and RTL:** Toggle labels translated; the summary line mirrors.
