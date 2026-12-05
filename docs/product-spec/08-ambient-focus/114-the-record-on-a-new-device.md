# 08.114 Ambient focus: the record on a new device

**Status:** reachable - `packages/core/src/habits.ts` exists and the import graph reaches it; `packages/core/tests/habits.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/worker/src/study-room.ts` and `packages/core/src/habits.ts`. The record view is AMB-9100; taking the record out is AMB-9800.

### AMB-11300 Opening the app on a device with no record

- **Parent / sub-features:** child of AMB-9100, children AMB-11300.1 (what shows), AMB-11300.2 (what is not asked), AMB-11300.3 (limits)
- **What it does:** Shows an empty record on a new device and asks nothing about where the old one went.
- **Rules and edge cases:**
  - 1. A new device shows today with no sessions and one line saying there is nothing yet, and the app never shows another device's days.
  - 2. The app never asks the user to bring a record from another device and never offers a code or an address.
  - 3. A session run on the new device records on it, and the app never writes it to another device.
  - 4. The app never shows a device's own name or its last use in the record.
  - 5. Where the app is opened on a second device while the first holds a record, each device shows its own days.
  - 6. The app never merges two devices' records and never counts one session twice.
  - 7. The app never asks the user which device to keep.
- **Data:** sessions.
- **API and events:** none.
- **UI:** the record view.
- **Repo placement:** session record.
- **Dependencies:** AMB-9100.
- **Acceptance:**
  - [ ] Today, empty.
  - [ ] Nothing asked.
  - [ ] Record stays on the device.
  - [ ] No device name shown.
  - [ ] No merging.
- **Test plan:** device check of the app on a fresh device, unit (record per device).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/worker/src/study-room.ts` keeps sessions for the app and no per device record is kept.
- **Arabic and RTL:** The line is translated.

### AMB-11301 A session run on two devices in one day

- **Parent / sub-features:** child of AMB-11300, children AMB-11301.1 (each device), AMB-11301.2 (a day's total), AMB-11301.3 (limits)
- **What it does:** Keeps a day's time on each device apart, since the app has one record per device.
- **Rules and edge cases:**
  - 1. A session on each of two devices records on its own device, and neither device shows the other's session.
  - 2. A day's total on one device adds only that device's sessions.
  - 3. The app never adds two devices' totals and never shows a figure across devices.
  - 4. A user who moves to a second device sees a day that starts from nothing, and the app says nothing about the first device's time.
  - 5. The app never syncs a session to a second device when it ends.
  - 6. A session's note stays with its own device, on the rule in AMB-9501.
  - 7. The app never counts a user's devices and never shows how many hold a record.
- **Data:** sessions.
- **API and events:** none.
- **UI:** the record view.
- **Repo placement:** session record.
- **Dependencies:** AMB-11300.
- **Acceptance:**
  - [ ] Each device its own.
  - [ ] Totals never combined.
  - [ ] Nothing said about the other device.
  - [ ] No sync at a session's end.
  - [ ] Notes stay put.
- **Test plan:** unit (two devices' records), check a day's total on each.
- **Sources:** our design.
- **Baseline:** `[ ]` no per device record exists.
- **Arabic and RTL:** Direction independent.

### AMB-11302 A device whose record was cleared

- **Parent / sub-features:** child of AMB-11300, children AMB-11302.1 (what shows), AMB-11302.2 (the app's part), AMB-11302.3 (limits)
- **What it does:** Keeps a cleared record from reading as a lost one.
- **Rules and edge cases:**
  - 1. A device whose app data was cleared shows an empty record and no line about lost days.
  - 2. The app never tells a user that days are missing and never offers to restore them.
  - 3. The app never keeps a copy of the record anywhere but the device, so nothing is restored.
  - 4. A user who exported the record before clearing it keeps their own file, on the rule in AMB-9800.
  - 5. The app never asks whether the user wants their record back.
  - 6. The app never counts the days a record held and never reports a number lost.
  - 7. The help states in one sentence that the record is kept on the device and no copy is made elsewhere.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-11300.
- **Acceptance:**
  - [ ] Empty record, no loss line.
  - [ ] No restore offered.
  - [ ] Nothing kept elsewhere.
  - [ ] Export is the user's own file.
  - [ ] Behaviour stated.
- **Test plan:** copy review, device check after clearing app data.
- **Sources:** our design.
- **Baseline:** `[ ]` no per device record exists.
- **Arabic and RTL:** The sentence is translated.

### AMB-11303 A device handed to someone else

- **Parent / sub-features:** child of AMB-11300, children AMB-11303.1 (the record), AMB-11303.2 (the notes), AMB-11303.3 (limits)
- **What it does:** Keeps a record readable by whoever holds the device, and says so plainly.
- **Rules and edge cases:**
  - 1. The record opens on a device without a lock and shows its days to whoever holds it, since the app has no account of its own.
  - 2. The app never asks for a passcode to open the record and never hides a day behind one.
  - 3. A session's note and a journal entry are as visible as the record on that device.
  - 4. The app never claims a record is private to one person and never says it is protected.
  - 5. The app never locks itself after a period and never asks for a code on returning.
  - 6. A user who wants the record kept from another person exports it and clears the app, on the rule in AMB-11302.
  - 7. The help states in one sentence that the record sits on the device and the device's own lock is what protects it.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-11300.
- **Acceptance:**
  - [ ] No passcode in the app.
  - [ ] Notes as visible as the record.
  - [ ] No privacy claim.
  - [ ] No app lock.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no lock path exists.
- **Sources:** our design.
- **Baseline:** `[ ]` no record lock exists.
- **Arabic and RTL:** The sentence is translated.

### AMB-11304 What a new device does not carry over

- **Parent / sub-features:** child of AMB-11300, children AMB-11304.1 (habits), AMB-11304.2 (settings), AMB-11304.3 (limits)
- **What it does:** Keeps habits, settings and scenes on the device they were set on.
- **Rules and edge cases:**
  - 1. A habit's marks stay on their device and never appear on a second one, on the rule in AMB-10103.
  - 2. A scene's volume stays on its device, on the rule in AMB-9600, and a second device starts at the app's own level.
  - 3. A chosen scene is not carried to a second device and the second device starts with the app's own scene.
  - 4. The app never asks a user to set up a second device from the first and never offers a code.
  - 5. The app never keeps an account that would carry a setting across devices.
  - 6. The app never shows a setting's value from another device.
  - 7. The help states in one sentence that a device keeps its own record, its own habits and its own scene settings.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-11300.
- **Acceptance:**
  - [ ] Habits stay put.
  - [ ] Volume stays put.
  - [ ] Scene not carried.
  - [ ] No setup code.
  - [ ] Behaviour stated.
- **Test plan:** copy review, device check of a second device's settings.
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/habits.ts` keeps habit marks for a device and no account carries them.
- **Arabic and RTL:** The sentence is translated.
