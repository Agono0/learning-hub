# 07.264 Design marketplace: a listing whose own screenshots the reader saves

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Screenshots and media are MKT-2800, screenshots that no longer match the item are MKT-19000, and picture files live in `packages/db/src/repos/images.ts`.

### MKT-26400 A listing whose own screenshots the reader saves to the device

- **Parent / sub-features:** child of MKT-2800, children MKT-26400.1 (the save), MKT-26400.2 (the user), MKT-26400.3 (limits)
- **What it does:** Saves one of a listing's screenshots to the reader's own device, and never saves the whole set without their word.
- **Rules and edge cases:**
  - 1. A reader saves one screenshot at a time, on the rule in MKT-2800.
  - 2. The app never saves every screenshot of a listing at once, on the rule in MKT-26404.
  - 3. A reader who saves a screenshot sees where it went, on the rule in MKT-26400.
  - 4. The app never saves a screenshot the publisher hid, on the rule in MKT-26404.
  - 5. A reader who saves a screenshot keeps the picture at the size the listing shows, on the rule in `packages/db/src/repos/images.ts`.
  - 6. The app never adds a watermark or a caption to a saved screenshot, on the rule in MKT-26404.
  - 7. A reader who saves a screenshot of a paid item sees it saved as any other, on the rule in MKT-26400.
- **Data:** the listing's own screenshots.
- **API and events:** none.
- **UI:** the item page; states: screenshot saved.
- **Repo placement:** `packages/db/src/repos/images.ts` for the listing's own pictures.
- **Dependencies:** MKT-2800.
- **Acceptance:**
  - [ ] One at a time.
  - [ ] Nothing saved in bulk.
  - [ ] Where it went shown.
  - [ ] No watermark.
  - [ ] Paid items save too.
- **Test plan:** unit (save path), manual script (save one screenshot and read the device's own folder).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/images.ts` holds a listing's own pictures at commit 37105ab and no rule covers a reader saving one.
- **Arabic and RTL:** A screenshot in a right to left layout saves as it is shown, with no mirroring.

### MKT-26401 A saved screenshot that no longer matches the item

- **Parent / sub-features:** child of MKT-26400, children MKT-26401.1 (the mismatch), MKT-26401.2 (the user), MKT-26401.3 (limits)
- **What it does:** Leaves a saved screenshot as the reader's own copy when the publisher replaces it, and never changes the file on the device.
- **Rules and edge cases:**
  - 1. A saved screenshot stays as it was saved when the publisher replaces it, on the rule in MKT-26400.
  - 2. The app never updates a saved screenshot on the device, on the rule in MKT-26404.
  - 3. A reader who opens the listing after a replacement sees the new screenshot there, on the rule in MKT-19000.
  - 4. The app never tells the reader their saved copy is out of date, on the rule in MKT-26401.
  - 5. A reader who saves the new screenshot has two files, on the rule in MKT-26400.
  - 6. The app never deletes a saved screenshot when the item is removed, on the rule in MKT-26401.
  - 7. A reader who reports a listing over a screenshot goes through the report path, on the rule in MKT-18100.
- **Data:** the listing's own screenshots.
- **API and events:** none.
- **UI:** the item page; states: screenshot replaced.
- **Repo placement:** `packages/db/src/repos/images.ts` for the listing's own pictures.
- **Dependencies:** MKT-26400.
- **Acceptance:**
  - [ ] Saved file kept.
  - [ ] Nothing updated on the device.
  - [ ] New one on the listing.
  - [ ] Two files after a second save.
  - [ ] Saved file kept after removal.
- **Test plan:** unit (mismatch path), manual script (save a screenshot, replace it as a publisher, reopen the listing).
- **Sources:** our design.
- **Baseline:** no rule covers a saved screenshot that no longer matches the item at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-26402 A screenshot saved from a listing in another language

- **Parent / sub-features:** child of MKT-26400, children MKT-26402.1 (the language), MKT-26402.2 (the user), MKT-26402.3 (limits)
- **What it does:** Saves the screenshot the reader is looking at in their own language when the listing has one, and never substitutes another language's picture.
- **Rules and edge cases:**
  - 1. A reader saves the screenshot shown in their own language when the listing has one, on the rule in MKT-26400.
  - 2. The app never saves another language's own screenshot in its place, on the rule in MKT-26404.
  - 3. A reader whose language has no screenshot sees the publisher's own default and that it is one, on the rule in MKT-26402.
  - 4. The app never labels a default screenshot as the reader's own language, on the rule in MKT-26402.
  - 5. A reader who changes the app's own language and saves again gets the other language's picture, on the rule in MKT-26400.
  - 6. The app never translates words inside a screenshot, on the rule in MKT-26404.
  - 7. A reader who saves a right to left screenshot sees it saved in that direction, on the rule in MKT-26402.
- **Data:** the listing's own screenshots per language.
- **API and events:** none.
- **UI:** the item page; states: another language.
- **Repo placement:** `packages/db/src/repos/images.ts` for the listing's own pictures.
- **Dependencies:** MKT-26400.
- **Acceptance:**
  - [ ] Reader's language used.
  - [ ] No substitution.
  - [ ] Default named.
  - [ ] No words translated.
  - [ ] Direction kept.
- **Test plan:** unit (language path), manual script (save a screenshot in two app languages).
- **Sources:** our design.
- **Baseline:** no rule covers a screenshot saved from a listing in another language at commit 37105ab.
- **Arabic and RTL:** This entry is the right to left case: a screenshot in a right to left layout saves as shown, unmirrored.

### MKT-26403 A saved screenshot the reader shares with someone

- **Parent / sub-features:** child of MKT-26400, children MKT-26403.1 (the share), MKT-26403.2 (the user), MKT-26403.3 (limits)
- **What it does:** Shares a saved screenshot through the phone's own share sheet, and never sends the listing's page in its place.
- **Rules and edge cases:**
  - 1. A shared screenshot goes through the phone's own share sheet, on the rule in MKT-26400.
  - 2. The app never sends the item's own page when the reader chose a screenshot, on the rule in MKT-26404.
  - 3. A reader who shares a screenshot sees the file before it goes, on the rule in MKT-26403.
  - 4. The app never adds the listing's own link to a shared screenshot, on the rule in MKT-26404.
  - 5. A reader who shares a screenshot of a paid item sends only the picture, on the rule in MKT-26403.
  - 6. The app never counts a shared screenshot as an install, on the rule in MKT-26404.
  - 7. A reader who shares the item page instead does so from the page's own share control, on the rule in MKT-8600.
- **Data:** the saved screenshot.
- **API and events:** none.
- **UI:** the item page; states: screenshot shared.
- **Repo placement:** `packages/db/src/repos/images.ts` for the listing's own pictures.
- **Dependencies:** MKT-26400.
- **Acceptance:**
  - [ ] Share sheet used.
  - [ ] File sent, not the page.
  - [ ] Preview before sending.
  - [ ] No link added.
  - [ ] No install counted.
- **Test plan:** unit (share path), manual script (share a saved screenshot and read what arrived).
- **Sources:** our design.
- **Baseline:** no rule covers a saved screenshot the reader shares with someone at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-26404 What saving a screenshot never changes

- **Parent / sub-features:** child of MKT-26400, children MKT-26404.1 (the limits), MKT-26404.2 (the user), MKT-26404.3 (limits)
- **What it does:** Keeps a save a copy on the reader's own device, and never a change to the listing, the item's own files, or the publisher's own count.
- **Rules and edge cases:**
  - 1. A save never changes the listing's own screenshots or their order, on the rule in MKT-2800.
  - 2. A save never changes the item's own files or version, on the rule in `packages/core/src/plugin.ts`.
  - 3. A save never changes the item's own install count, on the rule in MKT-13200.
  - 4. A save never changes the reader's own saved items list, on the rule in MKT-26400.
  - 5. A save never changes the publisher's own view of who looked, on the rule in MKT-26404.
  - 6. A save never changes what another reader sees on the listing, on the rule in MKT-26401.
  - 7. A save never changes the phone's own photo library beyond the one file, on the rule in MKT-26404.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page; states: any save.
- **Repo placement:** `packages/db/src/repos/images.ts` for the listing's own pictures.
- **Dependencies:** MKT-26400.
- **Acceptance:**
  - [ ] Listing kept.
  - [ ] Files kept.
  - [ ] Counts kept.
  - [ ] Saved list kept.
  - [ ] One file only.
- **Test plan:** unit (no stored change), manual script (save a screenshot and compare the listing).
- **Sources:** our design.
- **Baseline:** no rule covers what saving a screenshot never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
