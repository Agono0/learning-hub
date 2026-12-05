# 06.301 Page designer: a block that holds a file a reader can download

**Status:** reachable - `packages/core/src/design-tokens/index.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A block that holds a picture is DSG-11700, a page the user exports as a set of pictures is DSG-27800, and file data lives in `packages/db/src/repos/canvas.ts`.

### DSG-30100 A block that holds a file a reader can download

- **Parent / sub-features:** child of DSG-11700, children DSG-30100.1 (the file), DSG-30100.2 (the reader), DSG-30100.3 (limits)
- **What it does:** Lets a reader download a file the user attached, and never opens it in the page in place of downloading it.
- **Rules and edge cases:**
  - 1. A file block shows the file's own name, kind and size, on the rule in DSG-11700.
  - 2. The app never opens a file in the page instead of downloading it, on the rule in DSG-30104.
  - 3. A reader who downloads sees the file land with the name the user gave it, on the rule in DSG-30100.
  - 4. The app never changes a file's own bytes on the way to a reader, on the rule in DSG-30104.
  - 5. A user who attaches a file sees its size before saving, on the rule in DSG-30100.
  - 6. The app never counts a download as a page view, on the rule in DSG-30104.
  - 7. A reader whose download fails sees one plain line and can try again, on the rule in DSG-30101.
- **Data:** the file's own name and bytes.
- **API and events:** none.
- **UI:** the block; states: file attached.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-11700.
- **Acceptance:**
  - [ ] Name, kind, size shown.
  - [ ] Nothing opens in place.
  - [ ] Name kept on download.
  - [ ] Bytes unchanged.
  - [ ] Retry offered.
- **Test plan:** unit (file path), manual script (attach a file and download it as a reader).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the block's own data at commit 37105ab and no rule covers a file a reader can download.
- **Arabic and RTL:** The file's own name reads in its own direction, and the size in the reader's.

### DSG-30101 A file too large to attach

- **Parent / sub-features:** child of DSG-30100, children DSG-30101.1 (the large file), DSG-30101.2 (the reader), DSG-30101.3 (limits)
- **What it does:** Refuses a file over the page's own size limit in one line, and never stores half of it.
- **Rules and edge cases:**
  - 1. A file over the limit is refused in one plain line, on the rule in DSG-30100.
  - 2. The app never stores half of a refused file, on the rule in DSG-30104.
  - 3. A user who sees the line can attach a smaller file or a link, on the rule in DSG-30101.
  - 4. The app never cuts a file down to fit, on the rule in DSG-30101.
  - 5. A reader sees no block for a file that was refused, on the rule in DSG-30100.
  - 6. The app never counts a refused file as a broken block, on the rule in DSG-30104.
  - 7. A user whose file fits sees it attach as any other, on the rule in DSG-30100.
- **Data:** the file's own name and bytes.
- **API and events:** none.
- **UI:** the block editor; states: file too large.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-30100.
- **Acceptance:**
  - [ ] Refused in one line.
  - [ ] Nothing half stored.
  - [ ] Smaller file or link offered.
  - [ ] Nothing cut down.
  - [ ] No block for a refused file.
- **Test plan:** unit (large path), manual script (attach a file over the limit).
- **Sources:** our design.
- **Baseline:** no rule covers a file too large to attach at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### DSG-30102 A file a reader cannot open

- **Parent / sub-features:** child of DSG-30100, children DSG-30102.1 (the unopenable file), DSG-30102.2 (the reader), DSG-30102.3 (limits)
- **What it does:** Says when a file's own kind cannot be opened on a reader's device, and never downloads a file that will not open.
- **Rules and edge cases:**
  - 1. A file whose kind a reader's device cannot open says so in one line, on the rule in DSG-30100.
  - 2. The app never downloads a file that cannot open without saying so, on the rule in DSG-30104.
  - 3. A reader who sees the line can still download the file, on the rule in DSG-30102.
  - 4. The app never changes a file's own kind to make it open, on the rule in DSG-30102.
  - 5. A user who attaches an uncommon kind sees a plain note about it, on the rule in DSG-30100.
  - 6. The app never counts an unopenable file as a broken one, on the rule in DSG-30104.
  - 7. A reader on a device that can open it sees no line, on the rule in DSG-30102.
- **Data:** the file's own name and kind.
- **API and events:** none.
- **UI:** the block; states: kind not supported.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-30100.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Download still possible.
  - [ ] Kind not changed.
  - [ ] Note for the user.
  - [ ] No line on a device that opens it.
- **Test plan:** unit (kind path), manual script (open a page with an uncommon file kind on a phone).
- **Sources:** our design.
- **Baseline:** no rule covers a file a reader cannot open at commit 37105ab.
- **Arabic and RTL:** Direction follows the file's own name.

### DSG-30103 A file the user replaces after sharing

- **Parent / sub-features:** child of DSG-30100, children DSG-30103.1 (the replacement), DSG-30103.2 (the reader), DSG-30103.3 (limits)
- **What it does:** Gives a reader the new file when the user replaces one, and never leaves a reader with the old bytes without a word.
- **Rules and edge cases:**
  - 1. A replaced file shows the new one to a reader with a plain line about the change, on the rule in DSG-30100.
  - 2. The app never keeps serving the old bytes after a replacement, on the rule in DSG-30104.
  - 3. A reader who already downloaded the old file keeps it, on the rule in DSG-30103.
  - 4. The app never deletes a file from a reader's own device, on the rule in DSG-30103.
  - 5. A user who replaces a file sees both names in the block's own history, on the rule in DSG-30100.
  - 6. The app never counts a replacement as a new block, on the rule in DSG-30104.
  - 7. A reader who downloads again sees the new file first, on the rule in DSG-30103.
- **Data:** the file's own name and bytes.
- **API and events:** none.
- **UI:** the block; states: file replaced.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-30100.
- **Acceptance:**
  - [ ] New file served.
  - [ ] Change stated.
  - [ ] Old copy kept.
  - [ ] Both names in history.
  - [ ] New file first.
- **Test plan:** unit (replacement path), manual script (replace an attached file and download it again).
- **Sources:** our design.
- **Baseline:** no rule covers a file the user replaces after sharing at commit 37105ab.
- **Arabic and RTL:** The change line reads in the reader's own direction.

### DSG-30104 What a file block never does

- **Parent / sub-features:** child of DSG-30100, children DSG-30104.1 (the limits), DSG-30104.2 (the reader), DSG-30104.3 (limits)
- **What it does:** Keeps a file block a way to hand over a file, and never a way to run one or to reach a reader's own files.
- **Rules and edge cases:**
  - 1. A file block never runs a file in the page, on the rule in DSG-30104.
  - 2. A file block never reads anything from a reader's own device, on the rule in DSG-30104.
  - 3. A file block never changes a file's own bytes, on the rule in DSG-30100.
  - 4. A file block never changes the page's own style, on the rule in `packages/core/src/design-tokens/index.ts`.
  - 5. A file block never changes what a search finds in the page beyond the file's own name, on the rule in DSG-27900.
  - 6. A file block never changes another block's own data, on the rule in DSG-30104.
  - 7. A file block never changes what the app stores about the reader, on the rule in DSG-30104.
- **Data:** none.
- **API and events:** none.
- **UI:** the block; states: any file.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-30100.
- **Acceptance:**
  - [ ] Nothing runs.
  - [ ] Nothing read from the reader.
  - [ ] Bytes kept.
  - [ ] Search limited to the name.
  - [ ] Other blocks kept.
- **Test plan:** unit (no stored change), manual script (download a file and check nothing ran in the page).
- **Sources:** our design.
- **Baseline:** no rule covers what a file block never does at commit 37105ab.
- **Arabic and RTL:** Direction independent.
