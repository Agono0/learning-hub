# 08.85 Ambient focus: the app updates while a session runs

Repo checked at commit e8b2e70c. Template: `../00-entry-template.md`. Baseline read from the session record code and the app shell. Everything below is our design unless a Sources line says otherwise. The record is AMB-2000s and the interrupted session rule is AMB-7400; this covers a new version arriving.

### AMB-8300 An update that arrives during a session

- **Parent / sub-features:** child of AMB-2000, children AMB-8300.1 (wait), AMB-8300.2 (no notice), AMB-8300.3 (limits)
- **What it does:** Keeps an update from interrupting a session, since a session is the thing the user came for.
- **Rules and edge cases:**
  - 1. An update that arrives during a session waits until the session ends, and the app does not restart mid session.
  - 2. No notice about the update appears while a session runs.
  - 3. The app never closes a session to apply an update.
  - 4. The app never starts an update on its own without the user's action on the app store or the installer.
  - 5. A test asserts no restart mid session.
  - 6. A test asserts no notice during a session.
  - 7. A test asserts no automatic install.
- **Data:** session state.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** app shell.
- **Dependencies:** AMB-2000.
- **Acceptance:**
  - [ ] Update waits.
  - [ ] No notice mid session.
  - [ ] Session never closed.
  - [ ] Never automatic.
- **Test plan:** integration (update mid session), unit (no install path).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for an update.
- **Arabic and RTL:** Not applicable.

### AMB-8301 A session cut off by an update

- **Parent / sub-features:** child of AMB-8300, children AMB-8301.1 (record), AMB-8301.2 (minutes), AMB-8301.3 (limits)
- **What it does:** Keeps the minutes a user worked when an update does close the app, since an installer can override the app.
- **Rules and edge cases:**
  - 1. A session closed by an update is closed on the next start with the minutes marked before it (AMB-7400 rule 1).
  - 2. The record states the session ended when the app closed unexpectedly, and it does not name an update, since the app cannot tell.
  - 3. The minutes kept are the whole minutes marked, and no more.
  - 4. The app never treats an update as a completed session or as an abandoned one.
  - 5. A test asserts the minutes are kept.
  - 6. A test asserts no update is named in the record.
  - 7. A test asserts neither completed nor abandoned.
- **Data:** session record.
- **API and events:** none.
- **UI:** the record view.
- **Repo placement:** session code.
- **Dependencies:** AMB-8300, AMB-7400.
- **Acceptance:**
  - [ ] Minutes kept.
  - [ ] Update not named.
  - [ ] Marked whole minutes only.
  - [ ] Neither completed nor abandoned.
- **Test plan:** integration (kill then start), unit (record).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for a closed session.
- **Arabic and RTL:** The record line is translated.

### AMB-8302 The first start after an update

- **Parent / sub-features:** child of AMB-8300, children AMB-8302.1 (records), AMB-8302.2 (settings), AMB-8302.3 (limits)
- **What it does:** Keeps an update from costing a user their records, notes or settings.
- **Rules and edge cases:**
  - 1. Records, notes, settings and installed scenes survive an update as they were.
  - 2. The app shows no welcome back screen, no what's new screen and no tour after an update.
  - 3. The first start after an update opens the same screen the user left, or the session screen when no session runs.
  - 4. The app never asks the user to accept new terms after an update.
  - 5. A test asserts records and settings survive.
  - 6. A test asserts no what's new screen appears.
  - 7. A test asserts no terms prompt exists.
- **Data:** local store.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** app shell.
- **Dependencies:** AMB-8300.
- **Acceptance:**
  - [ ] Data survives.
  - [ ] No what's new.
  - [ ] Same screen.
  - [ ] No terms prompt.
- **Test plan:** integration (update then open), unit (no prompt).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for the first start.
- **Arabic and RTL:** Not applicable.

### AMB-8303 An update that changes a scene's files

- **Parent / sub-features:** child of AMB-8300, children AMB-8303.1 (scenes), AMB-8303.2 (levels), AMB-8303.3 (limits)
- **What it does:** Keeps an update from silently replacing what a user installed.
- **Rules and edge cases:**
  - 1. An update never replaces an installed scene's files, and scenes are updated only by the user from the scene list.
  - 2. A scene's level is kept across an app update (AMB-7801).
  - 3. An update never removes a scene, even one the app no longer offers.
  - 4. The app never re-downloads a scene on its own after an update.
  - 5. A test asserts scene files are unchanged.
  - 6. A test asserts the level survives.
  - 7. A test asserts no scene is removed or re-downloaded.
- **Data:** scene files, scene level.
- **API and events:** none.
- **UI:** the scene list.
- **Repo placement:** app shell, scene load.
- **Dependencies:** AMB-8300.
- **Acceptance:**
  - [ ] Scene files untouched.
  - [ ] Levels kept.
  - [ ] Nothing removed.
  - [ ] No re-download.
- **Test plan:** integration (update), unit (no fetch).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for scenes.
- **Arabic and RTL:** Not applicable.

### AMB-8304 What an update does not do

- **Parent / sub-features:** child of AMB-8300, children AMB-8304.1 (no notice), AMB-8304.2 (wording), AMB-8304.3 (limits)
- **What it does:** Keeps the app from advertising its own updates inside a focus session.
- **Rules and edge cases:**
  - 1. The app shows no update notice, badge or banner anywhere in a session, at any point.
  - 2. No copy says a new version is available, or that the app has been improved.
  - 3. The app never asks a user to rate it, review it or share it after an update.
  - 4. The help states that an update waits for the session to end, in one sentence.
  - 5. Wording is checked by the prohibited terms test used in this folder.
  - 6. A test asserts no update banner exists.
  - 7. A test asserts no rating prompt exists.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-8300.
- **Acceptance:**
  - [ ] No update notice.
  - [ ] No improvement wording.
  - [ ] No rating prompt.
  - [ ] Behaviour stated.
- **Test plan:** copy review, unit (no banner).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
