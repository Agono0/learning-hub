# 11.134 A shared library of images and files

A library holds media that many pages reuse. These entries say how rights and access carry with a file.

### PRM-1322 A file has its own audience

- **Parent / sub-features:** children PRM-1323, PRM-1324, PRM-1325, PRM-1329
- **What it does:** A file in the library has an audience, and a page that uses it shows it only to people the file's audience allows.
- **Rules and edge cases:**
  - 1. A page that embeds a file does not widen the file's audience.
  - 2. A reader who can read the page and not the file sees a placeholder.
  - 3. A test asserts that the placeholder carries no file name.
  - 4. The file's owner chooses the audience.
  - 5. A change to the file's audience applies to every page at once.
  - 6. A public page embeds only files marked public.
  - 7. The limits say that a person who can read a file can copy it.
- **Data:** an audience on the file.
- **API and events:** file audience changed event.
- **UI:** The file panel.
- **Repo placement:** `packages/core/src/permissions/media-library.ts` (new).
- **Dependencies:** PRM-010, PRM-410, PRM-1323, PRM-1324, PRM-1325, PRM-1329
- **Acceptance:**
  - [ ] Files have audiences.
  - [ ] Embeds do not widen them.
  - [ ] The placeholder test exists.
  - [ ] Owners choose.
  - [ ] Changes apply everywhere.
  - [ ] Public pages use public files.
  - [ ] The copy limit is stated.
- **Test plan:** an embed test, a placeholder test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no media library module exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1323 Rights notes

- **Parent / sub-features:** parent PRM-1322
- **What it does:** A file can carry a source line and a rights note that follow it into every page.
- **Rules and edge cases:**
  - 1. A rights note is plain text of up to 300 characters, our number.
  - 2. The note is shown wherever the file is shown.
  - 3. A test asserts that the note appears on an embed.
  - 4. A public page shows the note.
  - 5. A file without a note is marked unknown.
  - 6. The limits say that the app does not check rights.
- **Data:** a note per file.
- **API and events:** rights note set event.
- **UI:** The note field.
- **Repo placement:** `packages/core/src/permissions/media-library.ts` (new).
- **Dependencies:** PRM-1322
- **Acceptance:**
  - [ ] Notes are capped.
  - [ ] Notes follow the file.
  - [ ] The embed test exists.
  - [ ] Public pages show it.
  - [ ] Missing notes are marked.
  - [ ] The check limit is stated.
- **Test plan:** a note test, a public test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The note follows text direction.

### PRM-1324 Image data

- **Parent / sub-features:** parent PRM-1322
- **What it does:** Uploads are stripped of location and device data and re encoded.
- **Rules and edge cases:**
  - 1. Location and device fields are removed.
  - 2. The original is not kept unless the owner asks.
  - 3. A test asserts that no location remains.
  - 4. A kept original has the same audience.
  - 5. The size cap is 20 MB, our number.
  - 6. The limits say that the picture can show a place.
- **Data:** a stripped copy.
- **API and events:** upload processed event.
- **UI:** The upload screen.
- **Repo placement:** `packages/core/src/permissions/media-library.ts` (new).
- **Dependencies:** PRM-1322
- **Acceptance:**
  - [ ] Fields are removed.
  - [ ] Originals are optional.
  - [ ] The test exists.
  - [ ] Originals share the audience.
  - [ ] The cap is 20 MB.
  - [ ] The picture limit is stated.
- **Test plan:** a field test, a keep test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1325 Using a file in another workspace

- **Parent / sub-features:** parent PRM-1322
- **What it does:** A file copied to another workspace becomes a new file with a new audience and no link back.
- **Rules and edge cases:**
  - 1. A copy has its own owner.
  - 2. The rights note is copied.
  - 3. A test asserts that the copy has no link to the source file.
  - 4. The source audience is not copied.
  - 5. The copier is warned that rights may not allow a copy.
  - 6. The limits say that the app cannot enforce rights.
- **Data:** none.
- **API and events:** file copied event.
- **UI:** The copy dialog.
- **Repo placement:** `packages/core/src/permissions/media-library.ts` (new).
- **Dependencies:** PRM-1322
- **Acceptance:**
  - [ ] A copy has an owner.
  - [ ] Notes are copied.
  - [ ] The link test exists.
  - [ ] The audience is not copied.
  - [ ] A warning is shown.
  - [ ] The rights limit is stated.
- **Test plan:** a copy test, a warning test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1326 Replacing a file

- **Parent / sub-features:** parent PRM-1322
- **What it does:** Replacing a file keeps its id and audience and shows the new content to every user of it.
- **Rules and edge cases:**
  - 1. A replace keeps the id.
  - 2. The previous version is kept in history for the owner.
  - 3. A test asserts that pages show the new file.
  - 4. A replace notifies pages' owners by count.
  - 5. A replace of a public file asks for confirmation.
  - 6. The limits say that a cached copy may show the old file.
- **Data:** a version.
- **API and events:** file replaced event.
- **UI:** The replace dialog.
- **Repo placement:** `packages/core/src/permissions/media-library.ts` (new).
- **Dependencies:** PRM-1322, PRM-1202
- **Acceptance:**
  - [ ] The id is kept.
  - [ ] History keeps the old file.
  - [ ] The test exists.
  - [ ] Owners are told by count.
  - [ ] Public replace asks.
  - [ ] The cache limit is stated.
- **Test plan:** a replace test, a cache test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1327 Deleting a file in use

- **Parent / sub-features:** parent PRM-1322
- **What it does:** Deleting a file used by pages shows the count first and then leaves a removed marker.
- **Rules and edge cases:**
  - 1. The dialog shows the number of pages.
  - 2. A deleted file leaves a marker on those pages.
  - 3. A test asserts that the marker has no file name.
  - 4. The file goes to the trash for 30 days, our number.
  - 5. A restore returns the file to those pages.
  - 6. The limits say that readers may have saved the file.
- **Data:** a trash record.
- **API and events:** file deleted event.
- **UI:** The delete dialog.
- **Repo placement:** `packages/core/src/permissions/media-library.ts` (new).
- **Dependencies:** PRM-1322, PRM-1098
- **Acceptance:**
  - [ ] The count shows first.
  - [ ] A marker is left.
  - [ ] The test exists.
  - [ ] The trash lasts 30 days.
  - [ ] Restore returns it.
  - [ ] The saved limit is stated.
- **Test plan:** a delete test, a restore test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1328 Who used a file

- **Parent / sub-features:** parent PRM-1322
- **What it does:** The owner sees which pages use a file, limited to pages the owner may read.
- **Rules and edge cases:**
  - 1. The list shows pages the owner can read.
  - 2. A count shows hidden pages.
  - 3. A test asserts that no hidden page title appears.
  - 4. The list helps the owner decide about a delete.
  - 5. The list is not exported.
  - 6. The limits say that a count shows that hidden pages exist.
- **Data:** a usage index.
- **API and events:** usage viewed event.
- **UI:** The usage list.
- **Repo placement:** `packages/core/src/permissions/media-library.ts` (new).
- **Dependencies:** PRM-1322, PRM-1327
- **Acceptance:**
  - [ ] The list shows readable pages.
  - [ ] A count shows hidden pages.
  - [ ] The test exists.
  - [ ] The list supports deletes.
  - [ ] It is not exported.
  - [ ] The count limit is stated.
- **Test plan:** a usage test, a count test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1329 What this cannot promise

- **Parent / sub-features:** parent PRM-1322
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. A library cannot check rights.
  - 2. A library cannot stop copying of a readable file.
  - 3. A library cannot clear caches elsewhere.
  - 4. A library cannot hide a count of hidden pages fully.
  - 5. A library cannot make a picture lose its place.
  - 6. A library cannot recall a saved file.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/permissions/media-library.ts` (new).
- **Dependencies:** PRM-1322
- **Acceptance:**
  - [ ] The limits are stated.
  - [ ] The screen shows them.
  - [ ] The wording is plain.
  - [ ] No promise exceeds the design.
  - [ ] The list is reviewed with each change.
  - [ ] The copy is tested.
  - [ ] Arabic is reviewed.
- **Test plan:** a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The limits text is Arabic.
