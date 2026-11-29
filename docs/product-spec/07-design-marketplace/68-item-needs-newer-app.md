# 07.68 Design marketplace: an item that needs a newer app

Repo checked at commit 01ccc63c. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts` and the plugin loader. Everything below is our design unless a Sources line says otherwise. Item versioning is MKT-4400 and update checks are MKT-4501; this covers an item the installed app is too old to run.

### MKT-6800 An item whose minimum app version is newer

- **Parent / sub-features:** child of MKT-4501, children MKT-6800.1 (blocked), MKT-6800.2 (state), MKT-6800.3 (limits)
- **What it does:** Keeps an item from installing into an app that cannot run it, since a half working item looks like a broken app.
- **Rules and edge cases:**
  - 1. An item declares a minimum app version, and an app older than that version does not install it.
  - 2. The item page states the version the item needs and the version the reader has, both in plain numbers.
  - 3. The install control is not offered; the page offers a link to the app's update page instead.
  - 4. The app never installs the item and marks it broken later.
  - 5. A test asserts an older app cannot install the item.
  - 6. A test asserts both versions are shown.
  - 7. A test asserts no install control is rendered.
- **Data:** item minimum version, app version.
- **API and events:** none.
- **UI:** the item page.
- **Repo placement:** item page, install path.
- **Dependencies:** MKT-4501.
- **Acceptance:**
  - [ ] Blocked on an old app.
  - [ ] Both versions shown.
  - [ ] Update link offered.
  - [ ] Never installed then broken.
- **Test plan:** unit (version compare), integration (old app install).
- **Sources:** our design.
- **Baseline:** `[ ]` no minimum version rule.
- **Arabic and RTL:** Numbers use locale digits; the page mirrors.

### MKT-6801 An item installed before an app downgrade

- **Parent / sub-features:** child of MKT-6800, children MKT-6801.1 (state), MKT-6801.2 (settings), MKT-6801.3 (limits)
- **What it does:** Handles an item that was fine and is now too new for the app, since an app can be rolled back.
- **Rules and edge cases:**
  - 1. An installed item that the current app version cannot run is marked as needing a newer app, and it is not run.
  - 2. Its settings are kept, and they are there again once the app is updated.
  - 3. The app never deletes the item on its own, and the user can remove it.
  - 4. The mark appears in the installed list and on the item page, with the version needed.
  - 5. A test asserts the item is not run and its settings survive.
  - 6. A test asserts the mark carries the version.
  - 7. A test asserts nothing is deleted automatically.
- **Data:** item state, settings.
- **API and events:** none.
- **UI:** the installed list and item page.
- **Repo placement:** install path, item page.
- **Dependencies:** MKT-6800.
- **Acceptance:**
  - [ ] Marked, not run.
  - [ ] Settings kept.
  - [ ] Nothing auto deleted.
  - [ ] Version shown.
- **Test plan:** integration (downgrade then check), unit (settings kept).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for a downgrade.
- **Arabic and RTL:** The mark is translated.

### MKT-6802 What the publisher sets

- **Parent / sub-features:** child of MKT-6800, children MKT-6802.1 (field), MKT-6802.2 (raising), MKT-6802.3 (limits)
- **What it does:** Lets a publisher state a minimum app version without letting them break existing installs by surprise.
- **Rules and edge cases:**
  - 1. The minimum app version is one optional field on the item, and leaving it empty means any app that can run the item's format.
  - 2. Raising it applies to new installs at once and to existing installs only on the next app update, never in the middle of a session.
  - 3. Raising it above the current app's version is allowed, and the item is then marked for readers on that app.
  - 4. The field never accepts a range, a build number or a channel name, only a version.
  - 5. A test asserts an empty field means no minimum.
  - 6. A test asserts raising it never interrupts a running session.
  - 7. A test asserts a range is rejected.
- **Data:** item minimum version.
- **API and events:** none.
- **UI:** the publish form.
- **Repo placement:** publisher view.
- **Dependencies:** MKT-6800.
- **Acceptance:**
  - [ ] Optional field.
  - [ ] No mid session break.
  - [ ] Raising allowed.
  - [ ] Version only.
- **Test plan:** unit (field validation), integration (raise then check).
- **Sources:** our design.
- **Baseline:** `[ ]` no field.
- **Arabic and RTL:** Not applicable.

### MKT-6803 An item whose format the app dropped

- **Parent / sub-features:** child of MKT-6800, children MKT-6803.1 (dropped), MKT-6803.2 (message), MKT-6803.3 (limits)
- **What it does:** Handles an item built on an item format the app no longer runs, which is not the same as a version gap.
- **Rules and edge cases:**
  - 1. An item whose format the app no longer runs is marked as no longer supported, and it is not run.
  - 2. The mark is separate from the newer app mark, and the two are never merged into one message.
  - 3. The page states that updating the app will not help, in one sentence.
  - 4. The item stays listed and is not withdrawn, since it was published properly.
  - 5. A test asserts the two marks are distinct.
  - 6. A test asserts the update will not help sentence appears.
  - 7. A test asserts the item stays listed.
- **Data:** item format, item state.
- **API and events:** none.
- **UI:** the item page.
- **Repo placement:** item page.
- **Dependencies:** MKT-6800.
- **Acceptance:**
  - [ ] Marked unsupported.
  - [ ] Distinct from newer app.
  - [ ] Update will not help, stated.
  - [ ] Still listed.
- **Test plan:** unit (mark logic), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for a dropped format.
- **Arabic and RTL:** The mark and sentence are translated.

### MKT-6804 What a version gap does not promise

- **Parent / sub-features:** child of MKT-6800, children MKT-6804.1 (no guess), MKT-6804.2 (wording), MKT-6804.3 (limits)
- **What it does:** Keeps the app from guessing whether an item will work, since a guess that is wrong is worse than a clear no.
- **Rules and edge cases:**
  - 1. The app never installs an item it expects to work and warns afterwards.
  - 2. The app never offers to try anyway, force install or run at the user's risk.
  - 3. No copy says an item should work, probably works or may work.
  - 4. The check is on the declared version and the app version, and nothing else.
  - 5. Wording is checked by the prohibited terms test used in this folder.
  - 6. A test asserts no force install path exists.
  - 7. A test asserts no hedging string appears.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page.
- **Repo placement:** install path.
- **Dependencies:** MKT-6800.
- **Acceptance:**
  - [ ] No install then warn.
  - [ ] No force install.
  - [ ] No hedging copy.
  - [ ] Version check only.
- **Test plan:** unit (no path), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** Not applicable.
