# 08.170 Ambient focus: the app after the device is reset

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A reinstall is AMB-5600 and the record on a new device is AMB-11400. Records are read through `packages/db/src/repos/focus-extras.ts`.

### AMB-17000 The app after the device is reset

- **Parent / sub-features:** child of AMB-5600, children AMB-17000.1 (the app), AMB-17000.2 (the record), AMB-17000.3 (limits)
- **What it does:** Brings a user's scenes, records and habits back after their device is wiped and the app is installed again.
- **Rules and edge cases:**
  - 1. The app after a reset shows the user's record as it was and the app never shows an empty one, on the rule in AMB-11400.
  - 2. The app keeps the user's habits and their marked days and the app never marks a day again on its own.
  - 3. The app shows the user's scenes as not downloaded and the app never shows them as ready.
  - 4. The app never restores a session that was running at the reset, on the rule in AMB-14800.
  - 5. The app keeps the user's own length and volume for the next session, on the rule in AMB-14600.
  - 6. The app never shows a line about a reset.
  - 7. The app keeps the user's notes and their journal entries, on the rule in AMB-9600.
- **Data:** sessions, habits and notes read from the account.
- **API and events:** none.
- **UI:** the app's start; states: after a reset.
- **Repo placement:** db repo `packages/db/src/repos/focus-extras.ts`, db repo `packages/db/src/repos/habits.ts`.
- **Dependencies:** AMB-5600, AMB-11400, AMB-14800.
- **Acceptance:**
  - [ ] Record restored.
  - [ ] Habits and days kept.
  - [ ] Scenes not downloaded.
  - [ ] No session resumed.
  - [ ] Notes kept.
- **Test plan:** unit (restore after a reset), manual script (wipe a device, install the app, sign in).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/focus-extras.ts` holds session rows at commit 37105ab and no rule covers a device reset.
- **Arabic and RTL:** Direction independent.

### AMB-17001 A record restored with a session that never ended

- **Parent / sub-features:** child of AMB-17000, children AMB-17001.1 (the session), AMB-17001.2 (the record), AMB-17001.3 (limits)
- **What it does:** Ends a session the reset interrupted at the last time the app saw it.
- **Rules and edge cases:**
  - 1. A session the reset interrupted is recorded up to the last time the app saw it and the app never records it to the hour of the restore.
  - 2. The app never leaves the session open in the record.
  - 3. The app keeps the session's own scene and its habit day, on the rule in AMB-13200.
  - 4. The app never shows the session as failed.
  - 5. The app never counts the time the device was off as session time, on the rule in AMB-5900.
  - 6. The app never shows a line about an interrupted session.
  - 7. The app never counts the session twice if the account already had its end, on the rule in AMB-5800.
- **Data:** the session's last seen time written once.
- **API and events:** none.
- **UI:** the record; states: interrupted session closed.
- **Repo placement:** db repo `packages/db/src/repos/focus-extras.ts`.
- **Dependencies:** AMB-17000, AMB-5900, AMB-13200.
- **Acceptance:**
  - [ ] Recorded to the last seen time.
  - [ ] Session closed.
  - [ ] Scene and habit day kept.
  - [ ] Off time not counted.
  - [ ] Not counted twice.
- **Test plan:** unit (interrupted session), manual script (reset a device during a session).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a session interrupted by a reset at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-17002 A habit whose marked days came back

- **Parent / sub-features:** child of AMB-17000, children AMB-17002.1 (the days), AMB-17002.2 (the streak), AMB-17002.3 (limits)
- **What it does:** Keeps a habit's streak whole after its days come back with the record.
- **Rules and edge cases:**
  - 1. A habit's marked days come back as they were and the app never marks a day the user did not mark, on the rule in AMB-11900.
  - 2. The app never breaks the streak for the days the device was off.
  - 3. The app never marks the day of the restore on its own, on the rule in AMB-16900.
  - 4. The app keeps the habit's reminder time and the app never resets it, on the rule in AMB-16500.
  - 5. The app never counts the restore as a new habit.
  - 6. The app never shows a line about restored days.
  - 7. The app keeps the habit's link to its scene, on the rule in AMB-3300.
- **Data:** habit_days read from the account.
- **API and events:** none.
- **UI:** the habit screen; states: restored days.
- **Repo placement:** db repo `packages/db/src/repos/habits.ts`.
- **Dependencies:** AMB-17000, AMB-11900, AMB-16500.
- **Acceptance:**
  - [ ] Days as they were.
  - [ ] Streak whole.
  - [ ] Restore day unmarked.
  - [ ] Reminder kept.
  - [ ] Scene link kept.
- **Test plan:** unit (restored days), manual script (reset a device and open a habit).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers restored habit days at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-17003 A scene bought as a pack after a reset

- **Parent / sub-features:** child of AMB-17000, children AMB-17003.1 (the pack), AMB-17003.2 (the list), AMB-17003.3 (limits)
- **What it does:** Keeps a user's own pack in their list after a reset without downloading it again on its own.
- **Rules and edge cases:**
  - 1. A pack the user added before a reset stays in their scene list after it and the app never drops it.
  - 2. The app shows the pack as not downloaded and the app never downloads it without the user.
  - 3. The app keeps the pack's own version the user pinned, on the rule in AMB-4000.
  - 4. The app never shows the pack's scenes as ready before their files arrive.
  - 5. The app never counts a restored pack as a new download.
  - 6. The app never shows a line about a restored pack.
  - 7. The app keeps the user's own order of scenes from the pack, on the rule in AMB-13300.
- **Data:** pack installs read from the account.
- **API and events:** none.
- **UI:** the scene list; states: pack restored, files missing.
- **Repo placement:** db repo `packages/db/src/repos/focus-extras.ts`.
- **Dependencies:** AMB-17000, AMB-4000, AMB-13300.
- **Acceptance:**
  - [ ] Pack still listed.
  - [ ] Not downloaded on its own.
  - [ ] Pinned version kept.
  - [ ] Scenes not shown ready.
  - [ ] Order kept.
- **Test plan:** unit (restored pack), manual script (reset a device with an added pack).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a restored pack at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-17004 What a reset never does

- **Parent / sub-features:** child of AMB-17000, children AMB-17004.1 (no loss), AMB-17004.2 (no report), AMB-17004.3 (limits)
- **What it does:** Keeps a reset from losing a record, marking days or reporting the user.
- **Rules and edge cases:**
  - 1. A reset never loses a recorded session and the app never removes one from the account's record.
  - 2. The app never marks a habit day for the days the device was off.
  - 3. The app never reports that a device was reset.
  - 4. The app never counts a reset as a reinstall in a user's own numbers.
  - 5. The app never tells a focus partner that a user's device was reset, on the rule in AMB-3600.
  - 6. The app never shows a line asking the user to set the app up again.
  - 7. The help states in one sentence that the record comes back after a reset.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** AMB-17000, AMB-3600.
- **Acceptance:**
  - [ ] No record lost.
  - [ ] No day marked.
  - [ ] Nothing reported.
  - [ ] Partner not told.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (reset a device, sign in, read the record).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a reset may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
