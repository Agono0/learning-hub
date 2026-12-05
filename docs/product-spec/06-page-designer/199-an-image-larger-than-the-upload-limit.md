# 06.199 Page designer: an image larger than the upload limit

**Status:** reachable - `packages/core/src/archive-limits.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Images are stored through `packages/db/src/repos/images.ts` and the app's own limits sit in `packages/core/src/archive-limits.ts`. An image's crop is DSG-6400.

### DSG-19900 An image larger than the upload limit

- **Parent / sub-features:** child of DSG-6400, children DSG-19900.1 (the file), DSG-19900.2 (the user), DSG-19900.3 (limits)
- **What it does:** Refuses an image the app cannot store, before the upload starts, and says what the limit is in plain words.
- **Rules and edge cases:**
  - 1. An image over the limit is refused before the upload starts and the app never uploads it and fails at the end.
  - 2. The refusal names the limit and the app never shows a byte count alone.
  - 3. The block keeps its place on the page and the app never removes the block because its image was refused.
  - 4. The app never stores part of an image and never shows half a picture.
  - 5. The app never changes the user's file on their own device.
  - 6. A second try with a smaller image fills the same block and the app never adds a second block.
  - 7. The limit is the same for every block on every page and the app never raises it for one page.
- **Data:** the image's own file and its block.
- **API and events:** none.
- **UI:** the image block; states: empty, refused, stored.
- **Repo placement:** db repo `packages/db/src/repos/images.ts` for stored images; `packages/core/src/archive-limits.ts` for the limits.
- **Dependencies:** DSG-6400.
- **Acceptance:**
  - [ ] Refused before upload.
  - [ ] Limit named.
  - [ ] Block kept.
  - [ ] Nothing partial stored.
  - [ ] Second try in the same block.
- **Test plan:** unit (size check), manual script (drop an image over the limit onto a block).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/images.ts` stores images at commit 37105ab and no rule covers a file over the limit.
- **Arabic and RTL:** Direction independent.

### DSG-19901 An image the app shrinks to fit

- **Parent / sub-features:** child of DSG-19900, children DSG-19901.1 (the shrink), DSG-19901.2 (the page), DSG-19901.3 (limits)
- **What it does:** Shrinks a picture's stored size when it is over the limit only if the user asks, and never quietly replaces their file.
- **Rules and edge cases:**
  - 1. The app offers to shrink an image over the limit and never shrinks it without the user choosing to.
  - 2. The offer says the stored picture will be smaller and the app never claims the picture will look the same.
  - 3. The block keeps the picture's own shape after the shrink and the app never changes its crop, on the rule in DSG-6400.
  - 4. A user who declines the shrink can pick another file and the app keeps the block as it was.
  - 5. The app never shrinks an image that is already under the limit.
  - 6. The app never sends the user's file anywhere to be shrunk, and does the work on the device.
  - 7. A shrunk picture can be replaced by the user's own file later and the app never keeps the shrunk copy behind.
- **Data:** the stored image and its block.
- **API and events:** none.
- **UI:** the image block; states: over the limit, shrunk, replaced.
- **Repo placement:** db repo `packages/db/src/repos/images.ts` for stored images; `packages/core/src/archive-limits.ts` for the limit.
- **Dependencies:** DSG-19900, DSG-6400.
- **Acceptance:**
  - [ ] Only on request.
  - [ ] No promise of the same look.
  - [ ] Crop unchanged.
  - [ ] Decline keeps the block.
  - [ ] Nothing left behind.
- **Test plan:** unit (shrink path), manual script (shrink an over-limit image and compare the crop).
- **Sources:** our design.
- **Baseline:** no rule covers shrinking an image to fit at commit 37105ab; the limit is in `packages/core/src/archive-limits.ts`.
- **Arabic and RTL:** Direction independent.

### DSG-19902 A page whose image the app cannot store

- **Parent / sub-features:** child of DSG-19900, children DSG-19902.1 (the failure), DSG-19902.2 (the page), DSG-19902.3 (limits)
- **What it does:** Keeps a page readable when an image fails to store, and never shows the reader a broken block.
- **Rules and edge cases:**
  - 1. A block whose image never stored shows the block's own caption and a plain mark and the app never shows a broken picture frame to a guest.
  - 2. The app keeps the block's own height so the page does not move when the image is replaced.
  - 3. The owner sees one line about the failed image and the app never shows that line to a guest.
  - 4. The app never retries a failed upload on its own more than once.
  - 5. A page with one failed image still saves and the app never refuses the whole page.
  - 6. The app never writes a history entry for the failed image, on the rule in DSG-2200.
  - 7. A printed page with a failed image prints the caption alone, on the rule in DSG-19503.
- **Data:** the block's caption and the image's state.
- **API and events:** none.
- **UI:** the image block; states: stored, failed.
- **Repo placement:** db repo `packages/db/src/repos/images.ts` for stored images; db repo `packages/db/src/repos/canvas.ts` for the block.
- **Dependencies:** DSG-19900, DSG-2200.
- **Acceptance:**
  - [ ] Caption shown.
  - [ ] Height kept.
  - [ ] Owner told once.
  - [ ] Page saves.
  - [ ] Print shows the caption.
- **Test plan:** unit (failed image render), manual script (block the upload and open the page as a guest).
- **Sources:** our design.
- **Baseline:** no rule covers an image that fails to store at commit 37105ab; the block is in `packages/db/src/repos/canvas.ts`.
- **Arabic and RTL:** The caption keeps its own direction beside the mark.

### DSG-19903 An image replaced by a smaller one

- **Parent / sub-features:** child of DSG-19900, children DSG-19903.1 (the swap), DSG-19903.2 (the reader), DSG-19903.3 (limits)
- **What it does:** Swaps one image for another in the same block and keeps the block's own settings and place on the page.
- **Rules and edge cases:**
  - 1. The block keeps its own size, place and crop setting when the user replaces its image, on the rule in DSG-6400.
  - 2. The app never adds a second block for the new image.
  - 3. A replacement that is over the limit is refused the way DSG-19900 says, and the old image stays in the block.
  - 4. The app never deletes the old image while the page's history could still restore it, on the rule in DSG-2200.
  - 5. A guest who reloads sees the new image and the app never shows the old one from a cache.
  - 6. The app keeps the block's own caption unless the user changes it.
  - 7. The replacement is one step the user can undo and the app puts the old image back with it.
- **Data:** the block's image and its settings.
- **API and events:** none.
- **UI:** the image block; states: old image, new image.
- **Repo placement:** db repo `packages/db/src/repos/images.ts` for stored images; `packages/db/src/repos/canvas.ts` for the block.
- **Dependencies:** DSG-19900, DSG-6400.
- **Acceptance:**
  - [ ] Block settings kept.
  - [ ] No second block.
  - [ ] Refusal keeps the old image.
  - [ ] Guest sees the new one.
  - [ ] Undo restores.
- **Test plan:** unit (replace path), manual script (replace an image and undo it).
- **Sources:** our design.
- **Baseline:** no rule covers replacing a block's image at commit 37105ab; images live in `packages/db/src/repos/images.ts`.
- **Arabic and RTL:** Direction independent.

### DSG-19904 The room a page's images take

- **Parent / sub-features:** child of DSG-19900, children DSG-19904.1 (the total), DSG-19904.2 (the owner), DSG-19904.3 (limits)
- **What it does:** Keeps a page's images within the app's own total room and tells the owner when the page is close to it.
- **Rules and edge cases:**
  - 1. A page's images share one total room and the app never gives one page more room than another.
  - 2. The owner sees the room the page's images take and the app never shows that figure to a guest.
  - 3. The app says once when the page is close to the limit and never repeats the line on every edit.
  - 4. An image that would pass the total is refused before the upload starts, on the rule in DSG-19900.
  - 5. Removing an image frees its room at once and the app never keeps the space until the page is saved.
  - 6. The app never counts the same image twice when a block is copied, on the rule in DSG-9400.
  - 7. The app never counts a failed image against the total, on the rule in DSG-19902.
- **Data:** the room each image takes and the page's total.
- **API and events:** none.
- **UI:** the page's own settings; states: room left, near the limit.
- **Repo placement:** `packages/core/src/archive-limits.ts` for the total room; db repo `packages/db/src/repos/images.ts` for the images.
- **Dependencies:** DSG-19900, DSG-9400.
- **Acceptance:**
  - [ ] One total per page.
  - [ ] Owner sees it.
  - [ ] Said once.
  - [ ] Removal frees room.
  - [ ] Failed images not counted.
- **Test plan:** unit (total room), manual script (fill a page with images and watch the line appear).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/archive-limits.ts` holds the app's limits at commit 37105ab and no rule covers a page's total image room.
- **Arabic and RTL:** The figure follows the owner's own digits.
