# 08.77 Ambient focus: one account on two devices

Repo checked at commit cd47291d. Template: `../00-entry-template.md`. Baseline read from the session record code and the account path. Everything below is our design unless a Sources line says otherwise. The account is AMB-902 and the record view is AMB-900s; this covers the same account signed in twice.

### AMB-7500 Records from two devices

- **Parent / sub-features:** child of AMB-902, children AMB-7500.1 (records), AMB-7500.2 (views), AMB-7500.3 (limits)
- **What it does:** Keeps one account's records readable from both devices without merging what was done on each.
- **Rules and edge cases:**
  - 1. A record written on one device carries that device's name, and both devices' records appear in one list when signed in.
  - 2. Each record keeps its own measured length and its own times, and nothing is summed into a single figure across devices.
  - 3. The record view states the device on each row.
  - 4. The app never edits a record from one device to match the other.
  - 5. A test asserts both devices' records appear.
  - 6. A test asserts the device name on each row.
  - 7. A test asserts no cross device total exists.
- **Data:** session record, device name.
- **API and events:** none.
- **UI:** the record view.
- **Repo placement:** record view, account.
- **Dependencies:** AMB-902.
- **Acceptance:**
  - [ ] Both appear.
  - [ ] Device named per row.
  - [ ] Nothing summed.
  - [ ] Never edited to match.
- **Test plan:** integration (two devices), unit (row fields).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for two devices.
- **Arabic and RTL:** Device names render in their own direction.

### AMB-7501 Settings changed on both devices

- **Parent / sub-features:** child of AMB-7500, children AMB-7501.1 (settings), AMB-7501.2 (conflict), AMB-7501.3 (limits)
- **What it does:** Settles which settings win when both devices change them.
- **Rules and edge cases:**
  - 1. Settings are kept per account, and a change on one device reaches the other on its next start.
  - 2. Where both devices changed the same setting, the later change wins and the other device states that a setting changed elsewhere, naming it.
  - 3. The statement appears once, on the next start, and never in the middle of a session.
  - 4. A setting changed during a session takes effect at the next session, never mid session.
  - 5. A test asserts the later change wins.
  - 6. A test asserts the statement names the setting.
  - 7. A test asserts no mid session change.
- **Data:** settings per account.
- **API and events:** none.
- **UI:** settings, session screen.
- **Repo placement:** settings, account.
- **Dependencies:** AMB-7500.
- **Acceptance:**
  - [ ] Per account.
  - [ ] Later change wins.
  - [ ] Setting named once.
  - [ ] Never mid session.
- **Test plan:** integration (both devices), unit (apply timing).
- **Sources:** our design.
- **Baseline:** `[ ]` no settings rule across devices.
- **Arabic and RTL:** The statement is translated.

### AMB-7502 A session on both devices at once

- **Parent / sub-features:** child of AMB-7500, children AMB-7502.1 (allowed), AMB-7502.2 (records), AMB-7502.3 (limits)
- **What it does:** Lets two sessions run at once without either being wrong.
- **Rules and edge cases:**
  - 1. Two devices may run a session at the same time, and neither is stopped.
  - 2. Each produces its own record, and the two records stand side by side.
  - 3. The app never merges two overlapping sessions into one record.
  - 4. The app never warns about a session running elsewhere, since that is not a problem to fix.
  - 5. A test asserts two overlapping sessions both record.
  - 6. A test asserts no merge.
  - 7. A test asserts no warning appears.
- **Data:** session record.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** session code.
- **Dependencies:** AMB-7500.
- **Acceptance:**
  - [ ] Both run.
  - [ ] Two records.
  - [ ] No merge.
  - [ ] No warning.
- **Test plan:** integration (overlapping), unit (no merge).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for overlapping sessions.
- **Arabic and RTL:** Not applicable.

### AMB-7503 Signing out on one device

- **Parent / sub-features:** child of AMB-7500, children AMB-7503.1 (records), AMB-7503.2 (packs), AMB-7503.3 (limits)
- **What it does:** Keeps a sign out on one device from touching the other.
- **Rules and edge cases:**
  - 1. Signing out on one device removes that device's access to the account's records and leaves the other device signed in.
  - 2. The records written on the signed out device stay on that device and keep working without an account.
  - 3. Installed packs and their settings stay on the device after signing out.
  - 4. Signing out never deletes a record anywhere.
  - 5. A test asserts the other device stays signed in.
  - 6. A test asserts records and packs stay on the device.
  - 7. A test asserts nothing is deleted.
- **Data:** account session.
- **API and events:** none.
- **UI:** settings.
- **Repo placement:** account.
- **Dependencies:** AMB-7500.
- **Acceptance:**
  - [ ] One device only.
  - [ ] Records stay local.
  - [ ] Packs stay.
  - [ ] Nothing deleted.
- **Test plan:** integration (sign out one device), unit (no delete).
- **Sources:** our design.
- **Baseline:** `[ ]` sign out scope unstated.
- **Arabic and RTL:** Not applicable.

### AMB-7504 What two devices do not promise

- **Parent / sub-features:** child of AMB-7500, children AMB-7504.1 (no sync promise), AMB-7504.2 (wording), AMB-7504.3 (limits)
- **What it does:** Keeps the app from promising an instant sync it does not do.
- **Rules and edge cases:**
  - 1. No copy says records sync live, instantly or in real time, since they arrive on the next start.
  - 2. No copy promises a device limit or an unlimited number of devices.
  - 3. No copy offers to find a lost device or to see where a session was run.
  - 4. The help states that records from two devices appear in one list and that each keeps its own length, in one sentence.
  - 5. Wording is checked by the prohibited terms test used in this folder.
  - 6. A test asserts no live sync string exists.
  - 7. A test asserts no device limit is enforced or claimed.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-7500.
- **Acceptance:**
  - [ ] No live sync claim.
  - [ ] No device limit claim.
  - [ ] No location promise.
  - [ ] Help states it.
- **Test plan:** copy review, unit (string test).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
