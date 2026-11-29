# 07.87 Design marketplace: a publisher removes a screenshot

Repo checked at commit 32dacb64. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts` and the publish form. Everything below is our design unless a Sources line says otherwise. Screenshots are MKT-7200s and the viewer is MKT-8400; this covers one being taken away.

### MKT-8700 Removing a screenshot

- **Parent / sub-features:** child of MKT-7203, children MKT-8700.1 (remove), MKT-8700.2 (state), MKT-8700.3 (limits)
- **What it does:** Lets a publisher take a picture down without it lingering in a cache.
- **Rules and edge cases:**
  - 1. A publisher can remove a screenshot, and the item page stops showing it at once.
  - 2. The removal states the count left and raises the item's version with the change time.
  - 3. A removed screenshot is gone from the item and no copy is kept on the marketplace.
  - 4. The app never removes the last screenshot in a way that leaves the page claiming one exists.
  - 5. A test asserts the page updates at once.
  - 6. A test asserts the version is raised.
  - 7. A test asserts no copy is kept.
- **Data:** screenshots, item version.
- **API and events:** none.
- **UI:** the publish form and item page.
- **Repo placement:** publish, item page.
- **Dependencies:** MKT-7203
- **Acceptance:**
  - [ ] Gone at once.
  - [ ] Count and version stated.
  - [ ] No copy kept.
  - [ ] Page stays honest.
- **Test plan:** unit (remove), integration (page).
- **Sources:** our design.
- **Baseline:** `[ ]` no removal rule.
- **Arabic and RTL:** Counts use locale digits.

### MKT-8701 A cached copy of a removed screenshot

- **Parent / sub-features:** child of MKT-8700, children MKT-8701.1 (cache), MKT-8701.2 (viewer), MKT-8701.3 (limits)
- **What it does:** Keeps an old copy from being shown as if it were current.
- **Rules and edge cases:**
  - 1. A cached copy of a removed screenshot is dropped when the item page is next fetched, and it is never shown after that.
  - 2. A viewer already open on that screenshot states that it is no longer available and closes on the next action.
  - 3. The app never shows a removed screenshot from a cache without stating it may be out of date (MKT-7103).
  - 4. The app never re-fetches a removed screenshot.
  - 5. A test asserts the cache drops it.
  - 6. A test asserts the viewer line.
  - 7. A test asserts no re-fetch.
- **Data:** cached screenshots.
- **API and events:** none.
- **UI:** the viewer.
- **Repo placement:** item page.
- **Dependencies:** MKT-8700
- **Acceptance:**
  - [ ] Cache drops it.
  - [ ] Viewer states it.
  - [ ] Never shown as current.
  - [ ] No re-fetch.
- **Test plan:** unit (cache), integration (viewer).
- **Sources:** our design.
- **Baseline:** `[ ]` no cache rule.
- **Arabic and RTL:** The line is translated.

### MKT-8702 Removing a screenshot from an installed item's page

- **Parent / sub-features:** child of MKT-8700, children MKT-8702.1 (installed), MKT-8702.2 (version), MKT-8702.3 (limits)
- **What it does:** Keeps a screenshot change from looking like a new version of the item to install.
- **Rules and edge cases:**
  - 1. A screenshot removal never changes the item's installed files and never makes an update available.
  - 2. The item's version is raised, and the installed list does not show an update mark for it (MKT-7400).
  - 3. The page never asks a reader to update because a screenshot went.
  - 4. The app never reinstalls an item because its page changed.
  - 5. A test asserts no update mark appears.
  - 6. A test asserts the files are unchanged.
  - 7. A test asserts no update ask.
- **Data:** screenshots, item version, install state.
- **API and events:** none.
- **UI:** the installed list and item page.
- **Repo placement:** item page, installed list.
- **Dependencies:** MKT-8700
- **Acceptance:**
  - [ ] No update mark.
  - [ ] Files unchanged.
  - [ ] No update ask.
  - [ ] No reinstall.
- **Test plan:** integration (remove then check), unit (marks).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for installed items.
- **Arabic and RTL:** Not applicable.

### MKT-8703 Removing every screenshot

- **Parent / sub-features:** child of MKT-8700, children MKT-8703.1 (allowed), MKT-8703.2 (page), MKT-8703.3 (limits)
- **What it does:** Handles an item going back to no pictures, which the page already knows how to draw.
- **Rules and edge cases:**
  - 1. A publisher can remove every screenshot, and the page then draws as an item with none (MKT-7201).
  - 2. The page shows no gap, no filler and no note about the screenshots.
  - 3. The app never holds an item for review because its pictures went.
  - 4. The app never restores a removed screenshot on its own.
  - 5. A test asserts the page draws with none.
  - 6. A test asserts no gap or note.
  - 7. A test asserts no restore path.
- **Data:** screenshots.
- **API and events:** none.
- **UI:** the item page.
- **Repo placement:** item page.
- **Dependencies:** MKT-8700
- **Acceptance:**
  - [ ] Page draws with none.
  - [ ] No gap or note.
  - [ ] No review hold.
  - [ ] No restore.
- **Test plan:** unit (page), integration (remove all).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for removing all.
- **Arabic and RTL:** Not applicable.

### MKT-8704 What a removal does not promise

- **Parent / sub-features:** child of MKT-8700, children MKT-8704.1 (no notice), MKT-8704.2 (wording), MKT-8704.3 (limits)
- **What it does:** Keeps a removal from being announced or explained to readers.
- **Rules and edge cases:**
  - 1. The app sends no notice to readers, buyers or anyone else when a screenshot goes.
  - 2. The page states no reason for the removal and no date beyond the version change.
  - 3. No copy says an item has been updated with new pictures when one went.
  - 4. The help states that a publisher can change an item's screenshots, in one sentence.
  - 5. Wording is checked by the prohibited terms test used in this folder.
  - 6. A test asserts no notice path exists.
  - 7. A test asserts no reason field exists.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-8700
- **Acceptance:**
  - [ ] No notice.
  - [ ] No reason shown.
  - [ ] No new pictures claim.
  - [ ] Behaviour stated.
- **Test plan:** copy review, unit (no path).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
