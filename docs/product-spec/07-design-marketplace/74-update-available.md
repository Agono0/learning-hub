# 07.74 Design marketplace: an update available for an installed item

Repo checked at commit f2fe2bf1. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts` and the plugin loader. Everything below is our design unless a Sources line says otherwise. Item versioning is MKT-4400 and update checks are MKT-4501; this covers a newer version of something installed.

### MKT-7400 Seeing that an update exists

- **Parent / sub-features:** child of MKT-4501, children MKT-7400.1 (check), MKT-7400.2 (list), MKT-7400.3 (limits)
- **What it does:** Tells a reader an update exists without checking on its own behalf.
- **Rules and edge cases:**
  - 1. An update is found when the marketplace page is opened, and the app runs no background check.
  - 2. The installed list marks an item with a newer version and states the version available and the version installed.
  - 3. The app never installs an update without the reader's action.
  - 4. The app never checks on a schedule, at launch or while the app is idle.
  - 5. A test asserts no update is installed without an action.
  - 6. A test asserts both versions are shown.
  - 7. A test asserts no background check path exists.
- **Data:** item version.
- **API and events:** none.
- **UI:** the installed list and item page.
- **Repo placement:** install path.
- **Dependencies:** MKT-4501.
- **Acceptance:**
  - [ ] Found on page open.
  - [ ] Both versions shown.
  - [ ] Never auto installed.
  - [ ] No background check.
- **Test plan:** unit (mark), integration (page open).
- **Sources:** our design.
- **Baseline:** `[ ]` update marking unstated.
- **Arabic and RTL:** Versions render left to right.

### MKT-7401 What an update changes

- **Parent / sub-features:** child of MKT-7400, children MKT-7401.1 (what), MKT-7401.2 (settings), MKT-7401.3 (limits)
- **What it does:** States what an update will touch before it runs, since settings are the reader's.
- **Rules and edge cases:**
  - 1. The update states the new version, the date and one line of what changed from the publisher.
  - 2. The update keeps the reader's settings where the setting still exists in the new version.
  - 3. Where a setting no longer exists, the update drops it and states which setting was dropped, once.
  - 4. The update never resets all settings, and it never asks the reader to set the item up again.
  - 5. A test asserts settings survive an update.
  - 6. A test asserts a dropped setting is named.
  - 7. A test asserts no full reset path exists.
- **Data:** settings, item version.
- **API and events:** none.
- **UI:** the item page.
- **Repo placement:** install path.
- **Dependencies:** MKT-7400.
- **Acceptance:**
  - [ ] Version, date, change line.
  - [ ] Settings kept.
  - [ ] Dropped setting named.
  - [ ] No full reset.
- **Test plan:** unit (settings merge), integration (update).
- **Sources:** our design.
- **Baseline:** `[ ]` update contents unstated.
- **Arabic and RTL:** The change line is translated.

### MKT-7402 Declining an update

- **Parent / sub-features:** child of MKT-7400, children MKT-7402.1 (decline), MKT-7402.2 (later), MKT-7402.3 (limits)
- **What it does:** Keeps a reader who says no to an update from being asked again and again.
- **Rules and edge cases:**
  - 1. Declining an update keeps the installed version working and records the decline for that version.
  - 2. The mark changes to state the update was declined and stays until a newer version appears.
  - 3. The app never asks again about the same version, and it never blocks the item for being out of date.
  - 4. The reader can install the declined version later from the item page with one action.
  - 5. A test asserts the item keeps working after a decline.
  - 6. A test asserts no second ask for the same version.
  - 7. A test asserts the later install path works.
- **Data:** decline record.
- **API and events:** none.
- **UI:** the installed list.
- **Repo placement:** install path.
- **Dependencies:** MKT-7400.
- **Acceptance:**
  - [ ] Keeps working.
  - [ ] Mark states declined.
  - [ ] No repeat ask.
  - [ ] Install later works.
- **Test plan:** unit (decline state), integration (later install).
- **Sources:** our design.
- **Baseline:** `[ ]` no decline rule.
- **Arabic and RTL:** The mark is translated.

### MKT-7403 An update that needs a newer app

- **Parent / sub-features:** child of MKT-7400, children MKT-7403.1 (blocked), MKT-7403.2 (installed), MKT-7403.3 (limits)
- **What it does:** Uses the version rule already set for installs rather than inventing a second one.
- **Rules and edge cases:**
  - 1. An update whose minimum app version is newer than the app is not offered, and the mark states the app needs updating (MKT-6800).
  - 2. The installed version keeps working, and the reader is not left with a broken item.
  - 3. The update is offered again once the app is updated.
  - 4. The app never installs a blocked update and marks the item broken afterwards.
  - 5. A test asserts the update is not offered on an old app.
  - 6. A test asserts the installed version still works.
  - 7. A test asserts the update appears after an app update.
- **Data:** item version, app version.
- **API and events:** none.
- **UI:** the installed list.
- **Repo placement:** install path.
- **Dependencies:** MKT-7400, MKT-6800.
- **Acceptance:**
  - [ ] Blocked on an old app.
  - [ ] Installed version works.
  - [ ] Offered after the app update.
  - [ ] Never installed then broken.
- **Test plan:** unit (version gate), integration (app update).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for a blocked update.
- **Arabic and RTL:** The mark is translated.

### MKT-7404 What an update does not promise

- **Parent / sub-features:** child of MKT-7400, children MKT-7404.1 (no auto), MKT-7404.2 (wording), MKT-7404.3 (limits)
- **What it does:** Keeps the app from updating itself or calling an old version unsafe.
- **Rules and edge cases:**
  - 1. There is no automatic update, no update on launch and no setting to turn one on.
  - 2. No copy calls an older version unsafe, vulnerable or unsupported.
  - 3. No copy promises that an update fixes a problem the reader reported, since there is nowhere to report one.
  - 4. The help states that updates are installed by the reader from the item page, in one sentence.
  - 5. Wording is checked by the prohibited terms test used in this folder.
  - 6. A test asserts no auto update path exists.
  - 7. A test asserts no unsafe version string exists.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-7400.
- **Acceptance:**
  - [ ] No auto update.
  - [ ] No unsafe wording.
  - [ ] No fix promise.
  - [ ] Manual install stated.
- **Test plan:** copy review, unit (no path).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
