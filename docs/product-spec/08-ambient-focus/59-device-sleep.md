# 08.59 Ambient focus: the device going to sleep during a session

Repo checked at commit 528aca0f. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/audio-engine.ts`, `apps/worker/src/study-room.ts` and the focus session code. Everything below is our design unless a Sources line says otherwise. Background behaviour and battery are AMB-2000s; this covers the screen going off and the device suspending.

### AMB-5700 The screen going off mid session

- **Parent / sub-features:** child of AMB-2000, children AMB-5700.1 (keeps), AMB-5700.2 (state), AMB-5700.3 (limits)
- **What it does:** Keeps a session running when the screen turns off, since a focus session is often a dark phone on a desk.
- **Rules and edge cases:**
  - 1. The session keeps running when the screen turns off, and the timer keeps counting from the session's start, not from a foreground tick.
  - 2. The soundscape keeps playing where the platform allows background audio, and the session states that audio may stop if the platform suspends it.
  - 3. The app does not hold the screen awake, and there is no setting to keep it awake.
  - 4. Waking the screen shows the session with the correct elapsed time within one second.
  - 5. A session never ends because the screen turned off.
  - 6. A test asserts elapsed time is computed from the start time and matches after a wake.
  - 7. A test asserts no wake lock is requested.
- **Data:** session start, screen state.
- **API and events:** none.
- **UI:** the session screen after waking.
- **Repo placement:** focus session.
- **Dependencies:** AMB-2000.
- **Acceptance:**
  - [ ] Runs with the screen off.
  - [ ] Time from the start.
  - [ ] No wake lock.
  - [ ] Never ends on screen off.
- **Test plan:** unit (elapsed calculation), manual check with the screen off.
- **Sources:** our design.
- **Baseline:** `[ ]` no screen off rule.
- **Arabic and RTL:** Not applicable.

### AMB-5701 Audio stopped while the device was suspended

- **Parent / sub-features:** child of AMB-5700, children AMB-5701.1 (detect), AMB-5701.2 (resume), AMB-5701.3 (limits)
- **What it does:** Keeps the app honest when the platform stopped the audio and the session kept counting.
- **Rules and edge cases:**
  - 1. On return, the app compares the time it has been playing with the session's elapsed time and, where they differ by more than two seconds, states that audio stopped and for how long.
  - 2. The session keeps its elapsed time, since the user was still focusing even with no sound.
  - 3. Audio resumes only when the user resumes it, and never starts on its own after a suspension.
  - 4. The gap is recorded in the session's diagnostics, never in the session record, so the record does not claim silence was chosen.
  - 5. The line never blames the user's device, and states what happened without a cause.
  - 6. A test asserts a suspended gap produces the line and keeps elapsed time.
  - 7. A test asserts audio does not restart on its own.
- **Data:** playback duration, elapsed time.
- **API and events:** none.
- **UI:** a line on the session screen.
- **Repo placement:** audio engine, focus session.
- **Dependencies:** AMB-5700.
- **Acceptance:**
  - [ ] Gap detected over two seconds.
  - [ ] Elapsed time kept.
  - [ ] Manual resume.
  - [ ] Gap never in the record.
- **Test plan:** unit (gap detection), manual suspension check.
- **Sources:** our design.
- **Baseline:** `[ ]` no gap notice.
- **Arabic and RTL:** The line is translated.

### AMB-5702 A session longer than the device's battery allows

- **Parent / sub-features:** child of AMB-5700, children AMB-5702.1 (power off), AMB-5702.2 (record), AMB-5702.3 (limits)
- **What it does:** Keeps a session that was cut off by the device losing power from being lost or counted as complete.
- **Rules and edge cases:**
  - 1. A session interrupted by the device shutting down is recorded on the next launch from the last state the app wrote, with the end marked as interrupted rather than ended early.
  - 2. The interrupted session's time counts up to the last state write, not up to when the app next opens.
  - 3. The record states that the session was interrupted, in one line, with no cause given, since the app does not know the battery died.
  - 4. An interrupted session never counts as completed and never breaks a streak on its own (AMB-903 rule 4).
  - 5. The user can add a note to an interrupted session but cannot extend its time.
  - 6. A test asserts an interrupted session counts to the last write and is not completed.
  - 7. A test asserts the record gives no cause.
- **Data:** last state write.
- **API and events:** none.
- **UI:** the session record with an interrupted mark.
- **Repo placement:** session records.
- **Dependencies:** AMB-5700, AMB-900.
- **Acceptance:**
  - [ ] Marked interrupted.
  - [ ] Time to the last write.
  - [ ] Never completed.
  - [ ] No cause stated.
- **Test plan:** unit (interrupted path), integration (kill power mid session).
- **Sources:** our design.
- **Baseline:** `[ ]` no interrupted state.
- **Arabic and RTL:** The mark is translated.

### AMB-5703 Waking into a session that already ended

- **Parent / sub-features:** child of AMB-5700, children AMB-5703.1 (state), AMB-5703.2 (notice), AMB-5703.3 (limits)
- **What it does:** Handles the common case of waking the device after the planned length has passed.
- **Rules and edge cases:**
  - 1. A session whose planned length passed while the screen was off ends at its planned length, not at the moment of waking.
  - 2. The record shows the planned length and marks the session completed, since it ran its course.
  - 3. Waking shows the end screen once, with the summary, and then the app returns to its usual screen.
  - 4. No notification is sent for an end that happened while the screen was off unless notifications are on (AMB-3400).
  - 5. A session that passed its planned length is never extended retroactively and never shows extra time.
  - 6. A test asserts the end time is the planned end and not the wake time.
  - 7. A test asserts the end screen appears once.
- **Data:** session end, screen state.
- **API and events:** none.
- **UI:** the end screen.
- **Repo placement:** focus session.
- **Dependencies:** AMB-5700.
- **Acceptance:**
  - [ ] Ends at the planned length.
  - [ ] Completed, not extended.
  - [ ] End screen once.
  - [ ] No notification unless enabled.
- **Test plan:** unit (end time), manual check waking after the length.
- **Sources:** our design.
- **Baseline:** `[ ]` no wake-after-end rule.
- **Arabic and RTL:** The summary follows the screen's direction.

### AMB-5704 What screen off handling does not promise

- **Parent / sub-features:** child of AMB-5700, children AMB-5704.1 (no guarantee), AMB-5704.2 (wording), AMB-5704.3 (limits)
- **What it does:** States that the platform decides whether audio keeps playing, since the app cannot control every device's suspension rules.
- **Rules and edge cases:**
  - 1. No copy promises that sound keeps playing with the screen off on every device.
  - 2. No copy promises the app keeps running in the background indefinitely.
  - 3. The help states that a session keeps counting and that sound may stop, in one sentence.
  - 4. No copy offers a battery optimisation setting or asks the user to change system settings.
  - 5. No copy claims the app is battery friendly, since it does not measure that.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no string promises background audio on all devices.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-5700.
- **Acceptance:**
  - [ ] No all devices promise.
  - [ ] No indefinite background promise.
  - [ ] Counting and possible sound stop stated.
  - [ ] No system setting advice.
- **Test plan:** copy review, unit (string test).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
