# 06.160 Page designer: a picture the user swaps for another

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A picture block is DSG-11700 and cropping one is DSG-6400. Blocks are written through `packages/db/src/repos/canvas.ts`.

### DSG-16000 A picture the user swaps for another

- **Parent / sub-features:** child of DSG-11700, children DSG-16000.1 (the swap), DSG-16000.2 (the block), DSG-16000.3 (limits)
- **What it does:** Replaces a picture inside its block without making a new block or losing the block's place.
- **Rules and edge cases:**
  - 1. A swapped picture keeps the block's id and its place on the page and the app never makes a second block.
  - 2. The app keeps the block's own size and the app never resizes it for the new picture.
  - 3. The app keeps the block's caption and its description and the app never clears them for a swap, on the rule in DSG-15500.
  - 4. The app never keeps the old picture's file on the page after the swap.
  - 5. The app shows the new picture at once and the app never shows the old one while the new one loads.
  - 6. A swap that fails leaves the old picture and the app says in one line that the picture did not change.
  - 7. The app never counts a swap as a new block in the page's count, on the rule in DSG-4900.
- **Data:** blocks.source replaced for one block.
- **API and events:** PATCH `/api/pages/:id/blocks/:blockId` with `source`.
- **UI:** the picture block; states: old picture, new picture, swap failed.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`, picture block (path unknown at 37105ab).
- **Dependencies:** DSG-11700, DSG-6400, DSG-15500.
- **Acceptance:**
  - [ ] Block id and place kept.
  - [ ] Size kept.
  - [ ] Caption kept.
  - [ ] Old picture gone.
  - [ ] One line when it fails.
- **Test plan:** unit (swap a source), manual script (swap a picture and read the block's settings).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the block row at commit 37105ab with no rule about replacing its picture.
- **Arabic and RTL:** The new picture keeps its own direction and the app never mirrors it to match the page.

### DSG-16001 A swap the user takes back

- **Parent / sub-features:** child of DSG-16000, children DSG-16001.1 (the undo), DSG-16001.2 (the file), DSG-16001.3 (limits)
- **What it does:** Puts the earlier picture back with its crop, in one step.
- **Rules and edge cases:**
  - 1. Taking back a swap restores the earlier picture and the app never asks which one to keep.
  - 2. The app restores the earlier crop and its framing and the app never shows the new crop on the old picture.
  - 3. The app keeps the caption as it stands and the app never restores an older caption.
  - 4. The app never keeps the swapped out picture's file after the undo unless the user saved it elsewhere.
  - 5. The app takes the swap back only while the page's history holds it, on the rule in DSG-11100.
  - 6. The app never shows a line after the undo.
  - 7. The app keeps the block's place and size through the undo and never moves it.
- **Data:** the page's own history holds both sources.
- **API and events:** the undo endpoint restores the earlier block row.
- **UI:** the picture block; states: swapped, taken back.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`, page history (path unknown).
- **Dependencies:** DSG-16000, DSG-11100.
- **Acceptance:**
  - [ ] Earlier picture back.
  - [ ] Crop restored.
  - [ ] Caption unchanged.
  - [ ] Place and size kept.
  - [ ] No line shown.
- **Test plan:** unit (undo a swap), manual script (swap a picture, take it back).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers taking back a picture swap at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-16002 A swap while a guest is reading the page

- **Parent / sub-features:** child of DSG-16000, children DSG-16002.1 (the guest), DSG-16002.2 (the block), DSG-16002.3 (limits)
- **What it does:** Keeps a guest's page steady when its picture is swapped under them.
- **Rules and edge cases:**
  - 1. A picture swapped while a guest reads shows the new one on the guest's next load and the app never swaps it in mid-read.
  - 2. The app keeps the guest's place on the page and the app never jumps them to the picture.
  - 3. The app keeps the block's size so the page does not move under the guest and the app never reflows it for a new picture.
  - 4. The app never shows the old and the new picture together.
  - 5. The app never tells the guest that a picture changed.
  - 6. A guest who saved the page as a file keeps the picture they saved and the app never changes that file.
  - 7. The app never counts a guest's load as a view of the new picture alone.
- **Data:** none beyond blocks.
- **API and events:** the page read returns the current source.
- **UI:** the shared page; states: old picture, new picture.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-16000, DSG-2900.
- **Acceptance:**
  - [ ] New picture on next load.
  - [ ] Guest's place kept.
  - [ ] Page does not reflow.
  - [ ] Not both pictures.
  - [ ] No notice sent.
- **Test plan:** unit (swap during a read), manual script (swap a picture while a guest has the page open).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a swap during a guest's read at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-16003 A picture the user swaps for a file on the device

- **Parent / sub-features:** child of DSG-16000, children DSG-16003.1 (the upload), DSG-16003.2 (the page), DSG-16003.3 (limits)
- **What it does:** Keeps a swap from a file on the device whole when the upload fails or is slow.
- **Rules and edge cases:**
  - 1. A swap from a file on the device shows the picture only when the file has arrived and the app never shows a broken frame.
  - 2. The app keeps the old picture until then and the app never empties the block.
  - 3. The app never asks the user to choose the file twice.
  - 4. An upload that fails leaves the old picture and the app says in one line that the file did not load.
  - 5. The app never retries the upload on its own more than once.
  - 6. The app keeps the file's own name out of the page and never shows it to a reader.
  - 7. The app never counts a failed upload as a block change, on the rule in DSG-8500.
- **Data:** blocks.source set after the file is stored.
- **API and events:** the upload writes a file and then the block.
- **UI:** the picture block; states: uploading, swapped, failed.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`, upload handler (path unknown).
- **Dependencies:** DSG-16000, DSG-8500, DSG-11700.
- **Acceptance:**
  - [ ] No broken frame.
  - [ ] Old picture kept until then.
  - [ ] One line when it fails.
  - [ ] File name hidden.
  - [ ] No extra change counted.
- **Test plan:** unit (failed upload), manual script (swap from the device on a slow connection).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a swap from a device file at commit 37105ab.
- **Arabic and RTL:** The picture's own direction is kept and the app never mirrors it.

### DSG-16004 What a swap never does

- **Parent / sub-features:** child of DSG-16000, children DSG-16004.1 (no new block), DSG-16004.2 (no report), DSG-16004.3 (limits)
- **What it does:** Keeps a swap from making a block, changing a page or telling anyone about the picture.
- **Rules and edge cases:**
  - 1. A swap never makes a new block and the app never moves the block it replaces.
  - 2. The app never changes the page's block count, its outline or its reading order, on the rule in DSG-6200.
  - 3. The app never resizes the page for a new picture's shape, on the rule in DSG-13500.
  - 4. The app never reports a swap and never counts swaps.
  - 5. The app never sends the old picture to a reader who has not loaded the page.
  - 6. The app never keeps the old picture in the page's search text, on the rule in DSG-11900.
  - 7. The help states in one sentence that swapping a picture keeps its block.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** DSG-16000, DSG-6200, DSG-11900.
- **Acceptance:**
  - [ ] No new block.
  - [ ] Count and order unchanged.
  - [ ] Page not resized.
  - [ ] Nothing reported.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (swap a picture, check the outline and the count).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a swap may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
