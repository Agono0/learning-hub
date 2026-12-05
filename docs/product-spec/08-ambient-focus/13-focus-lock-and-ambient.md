# 08.13 Ambient focus: focus lock on the ambient screen

**Status:** reachable - `apps/web/app/focus/page.tsx` exists and the import graph reaches it; `packages/core/tests/focus-lock-ambient-exit.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `packages/core/src/focus-lock/battery.ts`, `apps/web/app/focus/page.tsx`, `apps/web/src/components/focus/SoundscapeBar.tsx` and `apps/worker/src/study-room.ts`. Focus lock is opt in everywhere in this file; nothing here blocks the user from leaving on their own terms. Everything below is our design unless a Sources line says otherwise.

### AMB-1300 What focus lock does on this screen

- **Parent / sub-features:** child of AMB-040, children AMB-1300.1 (scope), AMB-1300.2 (what it does not do), AMB-1300.3 (consent)
- **What it does:** While focus lock is on, the ambient screen hides navigation and non session controls, and shows the timer, the task and the soundscape bar only.
- **Rules and edge cases:**
  - 1. Focus lock hides app navigation, the scene switcher and the page designer entry, and keeps the timer, the task title and the soundscape controls.
  - 2. It never blocks the operating system, never hides the clock of the device and never prevents switching apps.
  - 3. It is off by default and starts only from an explicit toggle in the session screen or a scene that the user marked as locked.
  - 4. Starting it shows a one line confirmation naming the end time and the exit route before the screen changes.
  - 5. It never disables the exit control, never adds a penalty for leaving and never shows a guilt message.
  - 6. The lock ends automatically at the session end, and the app returns to the normal screen without a prompt.
  - 7. A lock with no session running is not possible; the two states are joined.
- **Data:** session flag `focusLock`.
- **API and events:** events `focus.lock.started`, `focus.lock.ended`.
- **UI:** a toggle in the session screen with the end time shown, and a minimal locked screen.
- **Repo placement:** `apps/web/app/focus/page.tsx` (extended), focus lock module.
- **Dependencies:** AMB-040, AMB-030.
- **Acceptance:**
  - [ ] Off by default, explicit start only.
  - [ ] End time and exit route stated before starting.
  - [ ] No penalty, no guilt copy.
  - [ ] Ends with the session.
- **Test plan:** UI (start and end), manual script (try every exit route), copy review.
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus-lock/battery.ts` exists for battery gating; the locked screen itself is not confirmed.
- **Arabic and RTL:** The locked screen mirrors; the exit control sits at the same relative corner as the start edge.

### AMB-1301 Starting a locked session from a scene

- **Parent / sub-features:** child of AMB-1300, children AMB-1301.1 (scene flag), AMB-1301.2 (confirmation), AMB-1301.3 (remember)
- **What it does:** A scene can be marked as locked so one action starts a session, applies the environment and enters focus lock, with the confirmation still shown the first time each day.
- **Rules and edge cases:**
  - 1. The scene holds a `startLocked` flag, off by default and never set by an imported scene without the user turning it on.
  - 2. The first use each day shows the confirmation with the duration and exit route; later uses the same day start directly with a brief toast naming the exit route.
  - 3. A scene with no timer preset cannot start locked, because there would be no end time.
  - 4. Importing a scene that has the flag shows a notice and leaves the flag off until the user enables it.
  - 5. The confirmation is skipped only after the user has acknowledged it once for that scene.
  - 6. Starting locked from a room is refused; the room host's lock does not apply to guests.
  - 7. The scene keeps its flag after use; it is not a one shot.
- **Data:** scene `startLocked`, per scene acknowledgement date.
- **API and events:** events `focus.lock.started` with source `scene`.
- **UI:** a locked toggle in the scene editor with a note about the confirmation.
- **Repo placement:** ambient scene module, focus lock module.
- **Dependencies:** AMB-1300, AMB-1200.
- **Acceptance:**
  - [ ] Imported scenes never start locked.
  - [ ] Confirmation shown once per day per scene.
  - [ ] No timer preset means no locked start.
  - [ ] Refused inside rooms.
- **Test plan:** UI (scene with and without timer), unit (daily acknowledgement), manual script (import a locked scene).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus-lock/scene-lock.ts` holds the flag in the user's own per-scene settings (so an imported scene cannot bring it on), refuses a scene with no end time and a locked start from a room, and confirms once per scene per day; the scene editor toggle and the screen wiring are not built.
- **Arabic and RTL:** Confirmation text is translated; the duration uses locale digits.

### AMB-1302 Leaving a locked session

- **Parent / sub-features:** child of AMB-1300, children AMB-1302.1 (exit), AMB-1302.2 (confirm), AMB-1302.3 (record)
- **What it does:** The user can leave a locked session at any time with one control and one confirmation, and the session is recorded honestly as ended early.
- **Rules and edge cases:**
  - 1. An exit control is always visible in the same place, reachable by keyboard with a single shortcut shown on screen.
  - 2. Exit asks one question with two choices: end the session or end and keep the elapsed time as a short session.
  - 3. There is no countdown timer, no hold to confirm gesture and no typing a phrase to leave.
  - 4. The session record marks `endedEarly: true` and never labels it a failure.
  - 5. Leaving does not reset the streak and never subtracts points.
  - 6. The confirmation remembers nothing across sessions, so it always appears.
  - 7. An exit during a room session also leaves the room audio state correctly (AMB-1304).
- **Data:** session `endedEarly`, `elapsedMs`.
- **API and events:** events `focus.lock.exited` with `endedEarly`.
- **UI:** a single exit control plus a two choice dialog.
- **Repo placement:** focus lock module, session record.
- **Dependencies:** AMB-1300, AMB-900.
- **Acceptance:**
  - [ ] Exit always visible and keyboard reachable.
  - [ ] No hold, countdown or phrase gate.
  - [ ] Record says ended early, no failure language.
  - [ ] Streak never reset.
- **Test plan:** UI (both exit choices), a11y (keyboard only exit), copy review.
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus-lock/ambient-exit.ts` holds the always visible exit control, the single shortcut shown on screen, the two choice question with no countdown, hold or phrase, and the record that marks the session ended early with no failure label and no streak reset; the exit control and dialog on the locked screen are not built.
- **Arabic and RTL:** Dialog buttons are translated and mirror; the shortcut hint uses the platform key name.

### AMB-1303 Locked screen layout

- **Parent / sub-features:** child of AMB-1300, children AMB-1303.1 (elements), AMB-1303.2 (quiet), AMB-1303.3 (accessibility)
- **What it does:** The locked screen shows a small, fixed set of elements: timer, task title, soundscape bar, a session note field and the exit control.
- **Rules and edge cases:**
  - 1. Elements: remaining time (largest), task title (one line, truncated), soundscape bar, a note field that saves locally, and the exit control.
  - 2. Nothing else renders: no streak, no stats, no upsell, no tips, no navigation.
  - 3. The note field is collapsed to one line until focused and saves on blur without a save button.
  - 4. All controls are reachable by keyboard with a visible focus ring of at least 2 px and 3:1 contrast.
  - 5. The screen announces state changes (start, pause, resume, end) politely to screen readers, never interrupting.
  - 6. Text sizes respect the user's browser font size setting and never fall below 16 px for body text.
  - 7. The locked screen works offline for its whole duration.
- **Data:** local session note.
- **API and events:** none.
- **UI:** the locked screen component.
- **Repo placement:** focus screen component.
- **Dependencies:** AMB-1300, AMB-600.
- **Acceptance:**
  - [ ] Only the five elements render.
  - [ ] Note saves on blur.
  - [ ] Focus ring meets contrast.
  - [ ] Works fully offline.
- **Test plan:** visual (locked screen), a11y (keyboard and screen reader), manual script (whole session offline).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus-lock/locked-layout.ts` fixes the five elements, the note field that saves on blur with no save button, the 2 px focus ring at 3:1 and the 16 px body floor, polite announcements and the offline requirement; the component is not built.
- **Arabic and RTL:** The whole screen mirrors; the timer digits follow the locale number setting and the note field keeps its own direction.

### AMB-1304 Lock with a room session

- **Parent / sub-features:** child of AMB-1300, children AMB-1304.1 (host), AMB-1304.2 (guest), AMB-1304.3 (leave)
- **What it does:** In a room, each member can lock their own screen, the host's lock never applies to guests, and leaving the room while locked is a single confirmed action.
- **Rules and edge cases:**
  - 1. A guest can start focus lock on their own screen at any time; the host is not notified.
  - 2. The host's focus lock changes nothing for guests; the room keeps working.
  - 3. Leaving a room from a locked screen uses the same exit control and ends the room membership first, then the lock.
  - 4. A guest who leaves the room keeps their session running if they chose "end and keep the elapsed time".
  - 5. The locked screen shows a small room chip when in a room, and the chip is the only way to see who else is present.
  - 6. Audio ownership transfer is not available from the locked screen; the user exits first.
  - 7. A room ending while a guest is locked shows a polite notice and leaves the guest's own session running.
- **Data:** room membership, per member lock state.
- **API and events:** room events unchanged.
- **UI:** room chip on the locked screen and the same exit dialog.
- **Repo placement:** focus screen, room client.
- **Dependencies:** AMB-1300, AMB-1204.
- **Acceptance:**
  - [ ] Host lock never affects guests.
  - [ ] Leaving a room ends membership before the lock.
  - [ ] Room end leaves the guest session running.
  - [ ] No audio transfer from the locked screen.
- **Test plan:** manual script (two devices, host locks, guest leaves), handler (room end while locked).
- **Sources:** our design.
- **Baseline:** `[x]` `apps/worker/src/study-room.ts` has the room state, and `packages/core/src/focus-lock/room-lock.ts` now holds the interaction rules: the host's lock never touches a guest, leaving runs membership first and lock second, a guest's session keeps running when the room ends, and no audio ownership transfer exists on the locked screen. The room client is not wired to it.
- **Arabic and RTL:** The room chip and dialog are translated and mirror.

### AMB-1305 Honest lock reporting

- **Parent / sub-features:** child of AMB-1300, children AMB-1305.1 (stats), AMB-1305.2 (no dark patterns), AMB-1305.3 (audit)
- **What it does:** Locked sessions are recorded like any other session, with an explicit note that the lock was on, and no stat rewards lock usage.
- **Rules and edge cases:**
  - 1. The session record stores `focusLock: true` and `endedEarly`, and nothing else about the lock.
  - 2. No streak, badge or score depends on using focus lock; a locked session counts the same as an unlocked one of the same length.
  - 3. There is no "you would have quit" style message, no lost progress animation and no comparison against other users.
  - 4. The stats screen can filter by lock usage for the user's own curiosity, and the filter is off by default.
  - 5. Weekly summaries never mention lock usage unless the user turned the filter on.
  - 6. Every place the lock appears in copy uses neutral words: "focus lock", never "discipline", "commitment" or "punishment".
  - 7. A review checklist in the repo lists the copy strings so a future change can be audited.
- **Data:** session record fields only.
- **API and events:** none.
- **UI:** optional filter on the stats screen.
- **Repo placement:** session record schema, stats screen, copy strings file.
- **Dependencies:** AMB-1300, AMB-900.
- **Acceptance:**
  - [ ] No stat depends on lock usage.
  - [ ] No guilt or comparison copy exists.
  - [ ] Filter is off by default.
  - [ ] Copy checklist exists and is current.
- **Test plan:** unit (stats with and without lock produce equal values), copy audit against the checklist.
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus-lock/lock-reporting.ts` stores only `focusLock` and `endedEarly`, credits time from elapsed time alone, defaults the stats filter off and ships the copy checklist (`LOCK_COPY_STRINGS` with `auditLockCopy`); the stats filter UI is not built.
- **Arabic and RTL:** Neutral copy is translated with the same neutral tone; no idiom that implies blame.

### AMB-1306 Lock state across devices

- **Parent / sub-features:** child of AMB-1300, children AMB-1306.1 (read only), AMB-1306.2 (second device), AMB-1306.3 (conflict)
- **What it does:** A lock started on one device shows on the user's other devices as read only state, and a second device can start its own session without disturbing the first.
- **Rules and edge cases:**
  - 1. Other devices show "session locked on <device name>" with the remaining time, and no exit control, because the lock belongs to the device that started it.
  - 2. Starting a session on a second device is allowed and asks once whether to end the first device's session; the default is to keep both running.
  - 3. Two running sessions on two devices never merge their elapsed time; the stats show them as separate sessions.
  - 4. The device name shown is the user's own device label, never a hardware identifier.
  - 5. A device that goes offline keeps its own lock and its own timer; state syncs on reconnect without changing the end time.
  - 6. Ending the lock on the starting device clears the read only state on the others within 5 seconds.
  - 7. There is no remote exit: a lock can only be ended from the device that started it, so a stolen or borrowed device cannot be unlocked from elsewhere.
- **Data:** session `deviceId`, `deviceLabel`; read only mirror per device.
- **API and events:** events `focus.lock.started`, `focus.lock.ended` (existing, now carrying device id).
- **UI:** a read only banner on the other devices with the device label and remaining time.
- **Repo placement:** session sync module, focus screen.
- **Dependencies:** AMB-1300, AMB-1104.
- **Acceptance:**
  - [ ] Read only on other devices with no exit control.
  - [ ] Second device start asks once.
  - [ ] Sessions never merge elapsed time.
  - [ ] No remote exit path exists.
- **Test plan:** manual script (two devices, lock on one, start on the other), unit (reconnect sync keeps the end time).
- **Sources:** our design.
- **Baseline:** `[x]` `packages/core/src/focus-lock/device-lock.ts` builds the read only banner with the user's own device label and no exit control, the second device start that asks once and defaults to keeping both sessions, the end time kept across a reconnect and the refusal of any remote exit; device sync is not built.
- **Arabic and RTL:** The banner is translated and mirrors; the device label keeps the user's own text direction.
