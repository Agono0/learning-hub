# 07.386 Design marketplace: the stored record behind a listing picture

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. What a screenshot may show is 07.125, a listing with several screenshots is 07.118, a listing with no screenshots is 07.178, and the picture records are `createImage`, `getImageByFilename`, `deleteImage` and `listImages` in `packages/db/src/repos/images.ts`.

### MKT-38600 A picture stored with no type

- **Parent / sub-features:** child of MKT-31000, children MKT-38600.1 (the type), MKT-38600.2 (the publisher), MKT-38600.3 (limits)
- **What it does:** Records that `createImage` stores the type `application/octet-stream` when none is given, and sets the rule that a listing never shows a picture whose type is unknown.
- **Rules and edge cases:**
  - 1. A picture stored with the fallback type is not shown on a listing, on the rule in MKT-31000.
  - 2. The app never serves a picture as a generic download in a listing, on the rule in MKT-38604.
  - 3. A publisher who adds one is told the file type was not recognized, on the rule in MKT-38600.
  - 4. The app never guesses the type from the file name alone, on the rule in MKT-38600.
  - 5. A publisher who picks a real image type is accepted, on the rule in MKT-38602.
  - 6. The app never changes the stored type after the fact, on the rule in MKT-38604.
  - 7. A test creates a picture with no type and finds it held back from the listing, on the rule in MKT-38601.
- **Data:** the picture's own type.
- **API and events:** none.
- **UI:** the listing editor; states: type not recognized.
- **Repo placement:** `packages/db/src/repos/images.ts` for `createImage`.
- **Dependencies:** MKT-31000.
- **Acceptance:**
  - [ ] Held back.
  - [ ] Not a download.
  - [ ] Publisher told.
  - [ ] No guess from name.
  - [ ] Real types accepted.
- **Test plan:** unit (create with no type), manual script (upload a file the app cannot name).
- **Sources:** `packages/db/src/repos/images.ts`.
- **Baseline:** `[ ]` `packages/db/src/repos/images.ts` sets `mime: input.mime || 'application/octet-stream'` at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-38601 Two records with one file name

- **Parent / sub-features:** child of MKT-38600, children MKT-38601.1 (the name), MKT-38601.2 (the publisher), MKT-38601.3 (limits)
- **What it does:** Records that `getImageByFilename` returns the first row it finds and the insert does not check for a repeated filename, and sets the rule that a repeat is refused.
- **Rules and edge cases:**
  - 1. A second picture with an existing file name is refused, on the rule in MKT-31000.
  - 2. The app never shows one listing the picture of another by a name clash, on the rule in MKT-38604.
  - 3. A publisher who hits the refusal is asked to upload again, on the rule in MKT-38601.
  - 4. The app never overwrites the first record, on the rule in MKT-38601.
  - 5. A reader opening a listing sees the right picture, on the rule in MKT-38602.
  - 6. The app never lets a user choose the stored name, on the rule in MKT-38604.
  - 7. A test inserts two with one name and finds one refused, on the rule in MKT-38600.
- **Data:** the picture's own file name.
- **API and events:** none.
- **UI:** the listing editor; states: name taken.
- **Repo placement:** `packages/db/src/repos/images.ts` for `getImageByFilename`.
- **Dependencies:** MKT-38600.
- **Acceptance:**
  - [ ] Repeat refused.
  - [ ] No cross listing.
  - [ ] Upload again.
  - [ ] First kept.
  - [ ] Right picture shown.
- **Test plan:** unit (two inserts one name), manual script (add two pictures with one name).
- **Sources:** `packages/db/src/repos/images.ts`.
- **Baseline:** `[ ]` `packages/db/src/repos/images.ts` reads the first row for a filename and inserts with no unique check in code at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-38602 A picture with a record but no data

- **Parent / sub-features:** child of MKT-38600, children MKT-38602.1 (the empty data), MKT-38602.2 (the reader), MKT-38602.3 (limits)
- **What it does:** Records that `data` may be null, so a record can exist for a file kept elsewhere, and sets what a listing shows when the file is gone.
- **Rules and edge cases:**
  - 1. A record with null data is looked up on disk by its file name, on the rule in MKT-31000.
  - 2. The app never shows a broken picture mark on a listing, on the rule in MKT-38604.
  - 3. A reader whose picture is missing sees the placeholder from the no-screenshots case, on the rule in MKT-38602.
  - 4. The app never deletes the record because the file is missing, on the rule in MKT-38602.
  - 5. A publisher is told which picture is missing, on the rule in MKT-38603.
  - 6. The app never invents a picture to fill the space, on the rule in MKT-38604.
  - 7. A test with null data and no file finds the placeholder used, on the rule in MKT-38601.
- **Data:** the picture's own data and file.
- **API and events:** none.
- **UI:** the listing page; states: picture missing.
- **Repo placement:** `packages/db/src/repos/images.ts` for `createImage`.
- **Dependencies:** MKT-38600.
- **Acceptance:**
  - [ ] Disk lookup.
  - [ ] No broken mark.
  - [ ] Placeholder used.
  - [ ] Record kept.
  - [ ] Publisher told.
- **Test plan:** unit (null data, no file), manual script (remove a stored file and open the listing).
- **Sources:** `packages/db/src/repos/images.ts`.
- **Baseline:** `[ ]` `packages/db/src/repos/images.ts` stores `data ?? null` at commit 37105ab and no rule covers a missing file.
- **Arabic and RTL:** Direction independent.

### MKT-38603 A picture list that has no limit

- **Parent / sub-features:** child of MKT-38600, children MKT-38603.1 (the list), MKT-38603.2 (the caller), MKT-38603.3 (limits)
- **What it does:** Records that `listImages` applies a limit only when a number is passed and passes the offset through unchecked, and sets the rule that a listing screen always passes a limit and a valid offset.
- **Rules and edge cases:**
  - 1. A listing screen always passes a limit to the picture list, on the rule in MKT-31000.
  - 2. The app never reads every picture in one call from a screen, on the rule in MKT-38604.
  - 3. A caller with a negative offset gets the first page, on the rule in MKT-38603.
  - 4. The app never passes a user's offset straight into the query, on the rule in MKT-38603.
  - 5. A screen that pages sees no picture twice, on the rule in MKT-38602.
  - 6. The app never orders pictures by anything but newest first on the list, on the rule in MKT-38604.
  - 7. A test lists with a negative offset and finds a valid page, on the rule in MKT-38601.
- **Data:** the list's own limit and offset.
- **API and events:** none.
- **UI:** none; this is a repo rule.
- **Repo placement:** `packages/db/src/repos/images.ts` for `listImages`.
- **Dependencies:** MKT-38600.
- **Acceptance:**
  - [ ] Limit always passed.
  - [ ] No full read.
  - [ ] Offset checked.
  - [ ] No repeats.
  - [ ] Newest first.
- **Test plan:** unit (negative offset), manual script (page through the picture list).
- **Sources:** `packages/db/src/repos/images.ts`.
- **Baseline:** `[ ]` `packages/db/src/repos/images.ts` applies the limit only when `typeof opts.limit === 'number'` and passes `offset` unchecked at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-38604 Limits of the picture records

- **Parent / sub-features:** child of MKT-38600, children MKT-38604.1 (the limits), MKT-38604.2 (the publisher), MKT-38604.3 (checks)
- **What it does:** Holds the limits for picture records, and never lets one case widen what a listing shows.
- **Rules and edge cases:**
  - 1. The picture records follow the limits here, on the rule in MKT-31000.
  - 2. The app never shows a picture the publisher did not add, on the rule in MKT-38604.
  - 3. A reader of the spec finds the limits in plain words, on the rule in MKT-38604.
  - 4. The app never changes a limit for one publisher, on the rule in MKT-38600.
  - 5. A publisher who hits a limit sees which one, on the rule in MKT-38601.
  - 6. The app never counts a limit hit as a fault, on the rule in MKT-38603.
  - 7. A publisher who reports a limit finds it logged, on the rule in MKT-38602.
- **Data:** the records' own limits.
- **API and events:** none.
- **UI:** none; this is a repo rule.
- **Repo placement:** `packages/db/src/repos/images.ts` for the records.
- **Dependencies:** MKT-38600.
- **Acceptance:**
  - [ ] Plain words.
  - [ ] Only added pictures.
  - [ ] Limit named.
  - [ ] Not a fault.
  - [ ] Report logged.
- **Test plan:** unit (limit path), manual script (read the limits beside the records).
- **Sources:** `packages/db/src/repos/images.ts`.
- **Baseline:** `[ ]` `packages/db/src/repos/images.ts` holds the records at commit 37105ab and no rule covers their limits.
- **Arabic and RTL:** Direction independent.
