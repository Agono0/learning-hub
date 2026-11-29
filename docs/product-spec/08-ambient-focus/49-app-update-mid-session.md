# 08.49 Ambient focus: an app update or restart during a session

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/audio-engine.ts`, the session state code and `apps/worker/src/study-room.ts`. Everything below is our design unless a Sources line says otherwise. Ordinary interruptions are AMB-2900; this covers the app itself restarting.

### AMB-4700 A session that survives a restart

- **Parent / sub-features:** child of AMB-2900, children AMB-4700.1 (state), AMB-4700.2 (resume), AMB-4700.3 (limits)
- **What it does:** Keeps a running session recoverable when the app restarts, so a crash or an update does not silently erase the time.
- **Rules and edge cases:**
  - 1. The session's start time, planned length and scene are written to local state at start and on each pause, so a restart can recover them.
  - 2. On restart the app offers to continue the session, naming how much time has passed since the last state write.
  - 3. Continuing resumes the timer from the state, counting only time the app was running (rule 5).
  - 4. Declining ends the session and records it as ended early at the last known time, with the restart noted.
  - 5. Time while the app was not running is never counted as focused time, since nothing was running to focus with.
  - 6. The offer is shown once; a second restart without a choice ends the session as ended early.
  - 7. A test asserts recovered focused time never includes the down time.
- **Data:** session state file.
- **API and events:** none.
- **UI:** a continue or end choice on restart.
- **Repo placement:** focus session, session state.
- **Dependencies:** AMB-2900.
- **Acceptance:**
  - [ ] State written at start and on pause.
  - [ ] Offer names the elapsed time.
  - [ ] Down time never counted.
  - [ ] Second restart ends it as ended early.
- **Test plan:** integration (kill and restart), unit (time arithmetic).
- **Sources:** our design.
- **Baseline:** `[ ]` no restart recovery.
- **Arabic and RTL:** The offer is translated; durations use locale digits.

### AMB-4701 An update that arrives mid session

- **Parent / sub-features:** child of AMB-4700, children AMB-4701.1 (defer), AMB-4701.2 (notice), AMB-4701.3 (limits)
- **What it does:** Keeps an app update from interrupting a session, since an update that restarts the app would break the point of the session.
- **Rules and edge cases:**
  - 1. An available app update is not installed while a session is running, and the app does not prompt during one.
  - 2. The update installs at the next launch when no session is running, or after the user chooses to update.
  - 3. A pending update is stated in the app's settings, not on the session screen.
  - 4. The session end screen may mention a pending update in one line, after the session has ended.
  - 5. A platform forced update ends the session and it is recovered by AMB-4700, not lost.
  - 6. No copy says an update is required during a session, and no update screen covers the session.
  - 7. A test asserts no update install starts while a session is active.
- **Data:** update state.
- **API and events:** none.
- **UI:** a pending update line in settings.
- **Repo placement:** session state, app shell.
- **Dependencies:** AMB-4700.
- **Acceptance:**
  - [ ] No update during a session.
  - [ ] Installs at next launch.
  - [ ] Pending update in settings only.
  - [ ] Forced update recovered, not lost.
- **Test plan:** unit (update guard), integration (forced update path).
- **Sources:** our design.
- **Baseline:** `[ ]` no update deferral.
- **Arabic and RTL:** The line is translated.

### AMB-4702 A session that was running when the device restarted

- **Parent / sub-features:** child of AMB-4700, children AMB-4702.1 (device restart), AMB-4702.2 (record), AMB-4702.3 (limits)
- **What it does:** Handles a device restart or a battery shutdown, where the app was not closed but stopped.
- **Rules and edge cases:**
  - 1. A session running when the device restarted is treated like an app restart (AMB-4700), with the same offer on next launch.
  - 2. If the device restarted more than 12 hours before the next launch, the session is closed automatically as ended early and no offer is made.
  - 3. The record states that the device restarted, without guessing why.
  - 4. A scene is restored to its last state, and sound does not start until the user resumes.
  - 5. A lock screen session is not resumed automatically after a device restart, since the lock state is gone.
  - 6. No copy blames the user's battery or the device.
  - 7. A test asserts no automatic sound after a device restart.
- **Data:** device restart marker.
- **API and events:** none.
- **UI:** the same offer, or a closed record.
- **Repo placement:** focus session, session state.
- **Dependencies:** AMB-4700.
- **Acceptance:**
  - [ ] Same recovery offer.
  - [ ] 12 hour auto close.
  - [ ] Record states the restart only.
  - [ ] No sound until resumed.
- **Test plan:** integration (restart fixture), unit (12 hour boundary).
- **Sources:** our design.
- **Baseline:** `[ ]` no device restart handling.
- **Arabic and RTL:** The offer and record lines are translated.

### AMB-4703 What recovery does not do

- **Parent / sub-features:** child of AMB-4700, children AMB-4703.1 (no invention), AMB-4703.2 (wording), AMB-4703.3 (limits)
- **What it does:** Keeps recovery from inventing time or claiming a session was completed when it was not.
- **Rules and edge cases:**
  - 1. Recovery never adds time for the period the app was not running, and never rounds a session up to its planned length.
  - 2. A recovered session is marked as recovered in its record, so history does not read as an unbroken session.
  - 3. No copy says a session was completed when it was recovered after an interruption.
  - 4. Recovery never merges two sessions into one record.
  - 5. A session recovered and then abandoned is recorded as ended early, not as completed.
  - 6. No copy calls recovery a restore of your progress.
  - 7. A test asserts a recovered record carries the recovered marker.
- **Data:** recovery marker.
- **API and events:** none.
- **UI:** a marker in the record's history row.
- **Repo placement:** focus records, strings.
- **Dependencies:** AMB-4700.
- **Acceptance:**
  - [ ] No invented time.
  - [ ] Recovered marker in the record.
  - [ ] Never called completed.
  - [ ] Never merges sessions.
- **Test plan:** unit (record fields), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no recovery marker.
- **Arabic and RTL:** The marker label is translated.

### AMB-4704 Recovery and other devices

- **Parent / sub-features:** child of AMB-4700, children AMB-4704.1 (sync), AMB-4704.2 (conflict), AMB-4704.3 (limits)
- **What it does:** Decides what happens when a session recovered on one device meets the same session on another.
- **Rules and edge cases:**
  - 1. Session state is local to the device, so a session started on one device is never recovered on another.
  - 2. Records sync normally once a session ends (AMB-4003), including recovered ones.
  - 3. A session recovered on device A and a separate session on device B produce two records, since both happened.
  - 4. No copy says a session continues on your other device.
  - 5. A session running on one device is not visible on another, and no list shows a running session elsewhere.
  - 6. Handing a session to another screen (AMB-1406) is a separate action and does not use recovery.
  - 7. A test asserts no session state is read from another device.
- **Data:** local session state only.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** focus session, sync.
- **Dependencies:** AMB-4700, AMB-4003.
- **Acceptance:**
  - [ ] State is device local.
  - [ ] Records sync after end.
  - [ ] Two devices, two records.
  - [ ] No cross device continuation claim.
- **Test plan:** unit (no remote state read), integration (two device fixture).
- **Sources:** our design.
- **Baseline:** `[ ]` no cross device rules.
- **Arabic and RTL:** Not applicable beyond dates.
