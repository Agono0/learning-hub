# 09.122 Uploads in shared pages

Repo facts checked at commit 37105ab against COL-460. Marks: `[x]` exists, `[~]` partial, `[ ]` not built. Files stay quarantined until scanned.

### COL-1250 Upload size and type limits

- **Parent / sub-features:** parent COL-460, children COL-1250.1 to COL-1250.2
- **What it does:** Bounds files added to shared pages.
- **Rules and edge cases:**
  1. A file is at most 25 MB (proposal).
  2. A page holds at most 200 MB of files in total (proposal).
  3. Allowed types are images, PDF, audio, plain text and common office files.
  4. Type is decided by content sniffing, not by the file name.
  5. Over a limit returns which limit failed.
  6. A test asserts that a renamed executable is refused.
- **Data:** file rows; new migration, number assigned at implementation.
- **API and events:** error codes `file_too_large`, `file_type_refused`.
- **UI:** an upload dialog.
- **Repo placement:** `packages/core/src/files/limits.ts` (new)
- **Dependencies:** COL-460
- **Acceptance:**
  - [ ] Limits hold.
  - [ ] Sniffing used.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] COL-460 covers annotations on an attachment; no upload limit rule is stated.
- **Arabic and RTL:** File names keep their own direction.

### COL-1251 Upload scan

- **Parent / sub-features:** parent COL-1250, children COL-1251.1 to COL-1251.2
- **What it does:** Checks files before others can open them.
- **Rules and edge cases:**
  1. A file is quarantined until a scan finishes.
  2. Quarantined files show a plain pending state to the uploader only.
  3. A failed scan removes the file and tells the uploader.
  4. A scan that does not finish in 2 minutes keeps the file quarantined and retries once (proposal).
  5. Scan results hold no file text.
  6. A test asserts that others cannot open quarantined files.
- **Data:** scan state column; new migration, number assigned at implementation.
- **API and events:** none.
- **UI:** a pending state.
- **Repo placement:** `packages/core/src/files/scan.ts` (new)
- **Dependencies:** COL-1250
- **Acceptance:**
  - [ ] Quarantine holds.
  - [ ] Failed removed.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No scan exists.
- **Arabic and RTL:** State text is translated.

### COL-1252 Resumable upload

- **Parent / sub-features:** parent COL-1250, children COL-1252.1 to COL-1252.2
- **What it does:** Survives bad networks.
- **Rules and edge cases:**
  1. Files upload in 1 MB chunks (proposal).
  2. A chunk retries up to 5 times with backoff.
  3. A broken upload resumes from the last good chunk within 24 hours.
  4. Each chunk has a checksum.
  5. A mismatched checksum retries that chunk only.
  6. A test asserts that only the failed chunk retries.
- **Data:** chunk state; new migration, number assigned at implementation.
- **API and events:** `PUT /api/files/:id/chunks/:n`.
- **UI:** a progress bar.
- **Repo placement:** `packages/core/src/files/resumable.ts` (new)
- **Dependencies:** COL-1250
- **Acceptance:**
  - [ ] Resume works.
  - [ ] Checksums checked.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No chunked upload exists.
- **Arabic and RTL:** Percent uses the locale digits.

### COL-1253 Image thumbnails

- **Parent / sub-features:** parent COL-1250, children COL-1253.1 to COL-1253.2
- **What it does:** Makes small previews for images.
- **Rules and edge cases:**
  1. A thumbnail is at most 320 pixels on the long side.
  2. Thumbnails are made after the scan passes.
  3. Metadata such as location is removed from thumbnails and from stored images.
  4. The original is kept unchanged except for metadata removal.
  5. A failed thumbnail shows a generic icon.
  6. A test asserts that location metadata is removed.
- **Data:** thumbnail refs; new migration, number assigned at implementation.
- **API and events:** none.
- **UI:** a thumbnail grid.
- **Repo placement:** `packages/core/src/files/thumbnail.ts` (new)
- **Dependencies:** COL-1250, COL-1251
- **Acceptance:**
  - [ ] Metadata removed.
  - [ ] Fallback icon.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No thumbnails exist.
- **Arabic and RTL:** None.

### COL-1254 File access in shared pages

- **Parent / sub-features:** parent COL-1250, children COL-1254.1 to COL-1254.2
- **What it does:** States who can open a file.
- **Rules and edge cases:**
  1. A file link works only for members with access to the page.
  2. Links expire after 10 minutes (proposal).
  3. A removed member cannot use an old link.
  4. Downloads are logged by count only.
  5. A file in a trashed page is not served.
  6. A test asserts that old links fail after member removal.
- **Data:** none.
- **API and events:** `GET /api/files/:id/url`.
- **UI:** a download action.
- **Repo placement:** `packages/core/src/files/access.ts` (new)
- **Dependencies:** COL-1250
- **Acceptance:**
  - [ ] Access checked.
  - [ ] Links expire.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No file access rule exists.
- **Arabic and RTL:** None.

### COL-1255 Files and young mode

- **Parent / sub-features:** parent COL-1250, children COL-1255.1 to COL-1255.2
- **What it does:** Sets safeguards.
- **Rules and edge cases:**
  1. Young members upload images and PDF only.
  2. Files are visible to teachers before other students.
  3. A teacher can remove any file.
  4. File names pass the content safety filter in packages/core/src/online/index.ts.
  5. Removal is logged.
  6. A test asserts that only images and PDF are accepted from young members.
- **Data:** none.
- **API and events:** error code `file_type_refused`.
- **UI:** an error note.
- **Repo placement:** `packages/core/src/files/young.ts` (new)
- **Dependencies:** COL-1250
- **Acceptance:**
  - [ ] Types limited.
  - [ ] Removal logged.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] filterContentSafety exists; not used here.
- **Arabic and RTL:** Filter covers Arabic names.
