# 08.58 Ambient focus: a session running on two devices at once

Repo checked at commit c42c699b. Template: `../00-entry-template.md`. Baseline read from `apps/worker/src/study-room.ts` and the session record code. Everything below is our design unless a Sources line says otherwise. Offline continuity is AMB-2300s; this covers the same account signed in twice while a session runs.

### AMB-5600 A second device opening the app mid session

- **Parent / sub-features:** child of AMB-4000, children AMB-5600.1 (state), AMB-5600.2 (start), AMB-5600.3 (limits)
- **What it does:** Decides what the second device shows when the account already has a session running elsewhere.
- **Rules and edge cases:**
  - 1. The second device shows the running session and states that it is running on another device, in one line.
  - 2. It shows the scene name, the elapsed time and the planned length, and it offers no pause or end control.
  - 3. Starting a new session on the second device is refused with the reason stated, since one session at a time is the rule (AMB-4000 rule 1).
  - 4. The second device never starts a soundscape of its own while the session runs elsewhere.
  - 5. The line names no device, so a shared account does not leak what device the other session is on.
  - 6. A test asserts the second device is read only and that a start is refused.
  - 7. A test asserts the line contains no device name.
- **Data:** session state per account.
- **API and events:** none.
- **UI:** the session screen on a second device.
- **Repo placement:** focus session.
- **Dependencies:** AMB-4000.
- **Acceptance:**
  - [ ] Running elsewhere stated.
  - [ ] Read only.
  - [ ] Start refused with a reason.
  - [ ] No device name.
- **Test plan:** unit (state), integration (two sessions on one account).
- **Sources:** our design.
- **Baseline:** `[ ]` no second device rules.
- **Arabic and RTL:** The line is translated.

### AMB-5601 Ending from the device that is not running it

- **Parent / sub-features:** child of AMB-5600, children AMB-5601.1 (no remote end), AMB-5601.2 (recovery), AMB-5601.3 (limits)
- **What it does:** Keeps the session on the device it started on, since ending it from elsewhere leaves a device playing with no owner.
- **Rules and edge cases:**
  - 1. The second device cannot end the session, since the sound would keep playing on the other device with nothing controlling it.
  - 2. The second device states that the session ends on the device it runs on, in one line.
  - 3. If the running device goes offline, the session still ends on its own schedule when it reconnects, and the second device shows the state once it is recorded.
  - 4. A session left open on a device that is lost ends at its planned length (AMB-4000 rule 3), and the second device shows the end once it records.
  - 5. No copy offers a remote end, a remote pause or a remote stop.
  - 6. A test asserts no end control exists on the second device and that a lost device's session ends at its planned length.
  - 7. A test asserts the recovery line is shown.
- **Data:** session state.
- **API and events:** none.
- **UI:** the session screen and one line.
- **Repo placement:** focus session.
- **Dependencies:** AMB-5600.
- **Acceptance:**
  - [ ] No remote end.
  - [ ] Where it ends stated.
  - [ ] Lost device session ends at planned length.
  - [ ] No remote controls offered.
- **Test plan:** unit (end path), integration (offline device).
- **Sources:** our design.
- **Baseline:** `[ ]` no remote end rules.
- **Arabic and RTL:** The line is translated.

### AMB-5602 Two devices offline, then both syncing

- **Parent / sub-features:** child of AMB-5600, children AMB-5602.1 (merge), AMB-5602.2 (conflict), AMB-5602.3 (limits)
- **What it does:** Handles the case where both devices recorded a session and then reconnect, since a duplicate record would double the user's hours.
- **Rules and edge cases:**
  - 1. Records merge by session id, so one session recorded on two devices stays one record (AMB-906 rule 6).
  - 2. Two different sessions recorded offline on two devices are both kept, since both happened.
  - 3. Where the two records of one session disagree on end time, the later write wins and the earlier value is dropped rather than kept as a second entry.
  - 4. Where the two disagree on whether the session ended early, the record keeps the ended early state, since it is the more specific fact.
  - 5. The stats page never counts one session twice after a merge, and the total is recomputed from merged records.
  - 6. A test asserts one session id from two devices produces one record and one total.
  - 7. A test asserts two distinct offline sessions are both kept.
- **Data:** session records.
- **API and events:** none.
- **UI:** the stats page.
- **Repo placement:** session records, sync.
- **Dependencies:** AMB-5600, AMB-906.
- **Acceptance:**
  - [ ] Merged by id.
  - [ ] Distinct sessions both kept.
  - [ ] Later write wins on end time.
  - [ ] Never double counted.
- **Test plan:** unit (merge fixtures), integration (two offline devices).
- **Sources:** our design.
- **Baseline:** `[ ]` merge by id exists for import; two device writes unspecified.
- **Arabic and RTL:** Not applicable beyond totals.

### AMB-5603 Signing out on one device

- **Parent / sub-features:** child of AMB-5600, children AMB-5603.1 (effect), AMB-5603.2 (other device), AMB-5603.3 (limits)
- **What it does:** Decides what signing out on one device does to a session running on another.
- **Rules and edge cases:**
  - 1. Signing out on one device never ends a session on another device, since that is a separate action.
  - 2. Signing out while a session runs on that same device ends the session and records it as ended early (AMB-4000 rule 5).
  - 3. The other device shows the session as still running, since it is.
  - 4. A record already written is kept after sign out and appears again when the account signs back in.
  - 5. No copy says signing out stops a session on all devices.
  - 6. A test asserts a session on another device survives a sign out and that a session on the signing out device ends early.
  - 7. A test asserts no string claims a global stop.
- **Data:** session state per device.
- **API and events:** none.
- **UI:** sign out.
- **Repo placement:** focus session, account.
- **Dependencies:** AMB-5600.
- **Acceptance:**
  - [ ] Other device unaffected.
  - [ ] Same device ends early.
  - [ ] Record kept.
  - [ ] No global stop claim.
- **Test plan:** unit (sign out path), integration (two devices).
- **Sources:** our design.
- **Baseline:** `[ ]` no sign out rules.
- **Arabic and RTL:** Not applicable.

### AMB-5604 What multi-device support does not include

- **Parent / sub-features:** child of AMB-5600, children AMB-5604.1 (no mirroring), AMB-5604.2 (no control), AMB-5604.3 (limits)
- **What it does:** States that the app does not mirror a session across devices or control one from another.
- **Rules and edge cases:**
  - 1. There is no multi-device session, no mirroring and no device handoff mid session.
  - 2. There is no remote control, no companion control and no casting of a scene to another device.
  - 3. There is no device list showing where a session runs.
  - 4. The help states that a session runs on one device at a time, in one sentence.
  - 5. No copy calls the app synchronised across devices or continuous across devices.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no mirroring, handoff or remote control route exists.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-5600.
- **Acceptance:**
  - [ ] No mirroring or handoff.
  - [ ] No remote control.
  - [ ] No device list.
  - [ ] One device at a time, stated.
- **Test plan:** copy review, unit (no route).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
