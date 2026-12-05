# 08.72 Ambient focus: what the app stores, stated in the app

Repo checked at commit 01ccc63c. Template: `../00-entry-template.md`. Baseline read from the session record code, the local draft and the settings page. Corrected 2026-12-02: one baseline said no screen states what is stored, and the storage panel does state it in categories and sizes; the negative is now the narrow one that is true. Everything below is our design unless a Sources line says otherwise. Export is AMB-906 and the record views are AMB-900s; this covers the screen that states what is kept.

### AMB-7000 The list of what is stored

- **Parent / sub-features:** child of AMB-902, children AMB-7000.1 (list), AMB-7000.2 (where), AMB-7000.3 (limits)
- **What it does:** Tells a user what the app keeps, in one place, since a user should not have to guess.
- **Rules and edge cases:**
  - 1. The screen lists five things: session records, the user's own notes and reflections, installed packs and their settings, the app's settings, and the local draft of a page (DSG-5700).
  - 2. Each item states where it is kept: on the device, or in the user's account when one is signed in.
  - 3. The list states that nothing is kept for analytics, advertising or profiling, since nothing is.
  - 4. The list is generated from the same record of stored kinds the app uses to build the export, so it cannot drift from what is actually kept.
  - 5. A test asserts every stored kind in the app appears in the list.
  - 6. A test asserts each item states where it is kept.
  - 7. A test asserts the analytics line exists.
- **Data:** stored kinds.
- **API and events:** none.
- **UI:** a privacy screen in settings.
- **Repo placement:** settings.
- **Dependencies:** AMB-902.
- **Acceptance:**
  - [ ] Five kinds listed.
  - [ ] Where each is kept.
  - [ ] No analytics statement.
  - [ ] Generated from the stored kinds.
- **Test plan:** unit (list coverage), visual check.
- **Sources:** our design.
- **Baseline:** `[~]` The nearest thing is the storage panel: `StoragePressurePanel` (`apps/web/src/components/pages/StoragePressurePanel.tsx:91`, mounted at `PageWorkspace.tsx:1150`) shows "What takes the space" with a size per category, so a screen does say something about what is stored. What no screen does is this entry's list of five kinds with where each is kept, and nothing generates that list from the stored kinds.
- **Arabic and RTL:** The screen mirrors; the list is translated.

### AMB-7001 Deleting what is stored

- **Parent / sub-features:** child of AMB-7000, children AMB-7001.1 (delete), AMB-7001.2 (effect), AMB-7001.3 (limits)
- **What it does:** Lets a user delete their records and notes from inside the app, since asking someone else is not a real option.
- **Rules and edge cases:**
  - 1. The screen offers deleting session records, deleting notes, and deleting everything the app keeps, each as a separate action.
  - 2. Each confirmation states what will go and that it cannot be undone.
  - 3. Deleting records never removes installed packs or their settings, since those are not records.
  - 4. Deleting everything removes records, notes, packs and settings and leaves the app as a fresh install.
  - 5. A deleted record is gone from the app at once and is not kept as a hidden copy.
  - 6. A test asserts each action removes only what it names.
  - 7. A test asserts no hidden copy is kept after a delete.
- **Data:** stored kinds.
- **API and events:** none.
- **UI:** three delete actions with confirmations.
- **Repo placement:** settings.
- **Dependencies:** AMB-7000.
- **Acceptance:**
  - [ ] Three separate actions.
  - [ ] Confirmations state what goes.
  - [ ] Records delete leaves packs.
  - [ ] Nothing hidden kept.
- **Test plan:** unit (each delete), integration (delete then check).
- **Sources:** our design.
- **Baseline:** `[ ]` no delete path from this screen.
- **Arabic and RTL:** Confirmations are translated.

### AMB-7002 What leaves the device

- **Parent / sub-features:** child of AMB-7000, children AMB-7002.1 (sent), AMB-7002.2 (not sent), AMB-7002.3 (limits)
- **What it does:** States plainly what the app sends anywhere, since that is the question this screen exists to answer.
- **Rules and edge cases:**
  - 1. The screen states that records and notes are sent to the user's account only when one is signed in, and nowhere else.
  - 2. It states that a session runs and records with no network and no account (AMB-6702 rule 1).
  - 3. It states that the app sends no usage data, no crash report and no device identifier.
  - 4. It states that a scene's audio is never recorded, analysed or sent.
  - 5. A test asserts the four statements appear and that no crash or usage field exists anywhere in the code path.
  - 6. A test asserts nothing about a session is sent without an account.
  - 7. A test asserts no audio leaves the device.
- **Data:** network paths.
- **API and events:** none.
- **UI:** a section on the screen.
- **Repo placement:** settings.
- **Dependencies:** AMB-7000.
- **Acceptance:**
  - [ ] Account only, stated.
  - [ ] Works without an account, stated.
  - [ ] No usage or crash data.
  - [ ] Audio never leaves.
- **Test plan:** unit (network calls), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no statement of what is sent.
- **Arabic and RTL:** The section is translated.

### AMB-7003 Exporting the user's own records

- **Parent / sub-features:** child of AMB-7000, children AMB-7003.1 (export), AMB-7003.2 (contents), AMB-7003.3 (limits)
- **What it does:** Points a user at the export from the same screen, since wanting your own data is the reason to open it.
- **Rules and edge cases:**
  - 1. The screen links to the export of sessions and journal, which writes a JSON file the user keeps (AMB-906).
  - 2. The export holds records, notes and the app's settings and never holds a pack's audio files.
  - 3. The export is written on the device and is never sent anywhere by the app.
  - 4. The screen states that the export is the user's copy and that the app does not keep a copy of it.
  - 5. A test asserts the export excludes pack audio and is never uploaded.
  - 6. A test asserts the link reaches the export.
  - 7. A test asserts no copy of the export is kept.
- **Data:** export contents.
- **API and events:** none.
- **UI:** a link to the export.
- **Repo placement:** settings.
- **Dependencies:** AMB-7000, AMB-906.
- **Acceptance:**
  - [ ] Link to export.
  - [ ] No pack audio.
  - [ ] Written on the device.
  - [ ] No copy kept.
- **Test plan:** unit (export contents), integration (export).
- **Sources:** our design.
- **Baseline:** `[ ]` no link from this screen.
- **Arabic and RTL:** Not applicable.

### AMB-7004 What this screen does not claim

- **Parent / sub-features:** child of AMB-7000, children AMB-7004.1 (no certification), AMB-7004.2 (wording), AMB-7004.3 (limits)
- **What it does:** Keeps the screen from becoming a compliance badge or a promise about someone else's systems.
- **Rules and edge cases:**
  - 1. No copy claims a certification, an audit, a standard or a compliance level.
  - 2. No copy claims the app is anonymous, private by design or unable to see a user's data, since an account holds records.
  - 3. No copy promises what a device's backup does with the app's files, since that is outside the app.
  - 4. No copy promises deletion from a backup the user made.
  - 5. The help states what the screen lists, in one sentence.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no certification, anonymity or backup promise string exists.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-7000.
- **Acceptance:**
  - [ ] No certification claim.
  - [ ] No anonymity claim.
  - [ ] No backup promise.
  - [ ] Contents stated.
- **Test plan:** copy review, unit (string test).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
