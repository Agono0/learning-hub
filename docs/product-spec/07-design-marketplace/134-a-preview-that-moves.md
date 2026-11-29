# 07.134 Design marketplace: a preview that moves

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A screenshot on an item is MKT-12500 and an item with no screenshot is MKT-9600. Items are shaped by `communityItemSchema` in `packages/core/src/online/index.ts`.

### MKT-13400 A preview that plays while the user watches

- **Parent / sub-features:** child of MKT-9100, children MKT-13400.1 (the play), MKT-13400.2 (the stop), MKT-13400.3 (limits)
- **What it does:** Shows an item's preview moving so a user can see how a design behaves before installing it.
- **Rules and edge cases:**
  - 1. A preview that moves plays while the item's page is open and the app never plays it in a search result.
  - 2. The app never plays a preview on its own before the user has looked at the page for a moment.
  - 3. The app stops the preview when the user scrolls past it and starts it again when it comes back.
  - 4. The app never plays a preview on a page the user opened in the background.
  - 5. A user who turns motion off in the app sees a still frame and the app never plays the preview anyway.
  - 6. The app never plays sound with a preview.
  - 7. The app never shows a line about the preview moving.
- **Data:** items.preview_kind (`still` or `moving`), items.preview_frames as a small set of stills, migration 040.
- **API and events:** GET `/api/marketplace/items/:id` returns the preview kind and frames.
- **UI:** the item page; states: playing, paused off screen, still frame for reduced motion.
- **Repo placement:** core marketplace module, web page for the item (path unknown at 37105ab), strings.
- **Dependencies:** MKT-9100, MKT-12500, MKT-9600.
- **Acceptance:**
  - [ ] Plays only on the item page.
  - [ ] Stops off screen.
  - [ ] Never in the background.
  - [ ] Still frame when motion is off.
  - [ ] No sound.
- **Test plan:** unit (preview kind read), UI (scroll past and back), manual script (turn motion off, open the page).
- **Sources:** our design.
- **Baseline:** `[ ]` `communityItemSchema` in `packages/core/src/online/index.ts` carries a screenshot reference at commit 37105ab and no preview kind.
- **Arabic and RTL:** A moving preview keeps the design's own direction and never mirrors it for the page's language.

### MKT-13401 A preview that is a short run of stills

- **Parent / sub-features:** child of MKT-13400, children MKT-13401.1 (the frames), MKT-13401.2 (the size), MKT-13401.3 (limits)
- **What it does:** Builds a moving preview from a few still frames so it loads on a slow connection and costs the publisher nothing.
- **Rules and edge cases:**
  - 1. A moving preview is a short run of still frames and the app never loads a video file for it.
  - 2. The app never loads more than eight frames for one preview, proposal, and the app never downloads frames while the page is idle.
  - 3. A frame is small enough to draw in the item's page and the app never downloads a full size image for a preview.
  - 4. The app shows the first frame at once and the rest follow, and the app never leaves the page blank while frames arrive.
  - 5. A connection too slow to fetch the frames leaves the first frame on screen and the app never retries in a loop.
  - 6. The app never keeps a preview's frames after the user leaves the page.
  - 7. The app never shows a line about frames or loading.
- **Data:** items.preview_frames (json array of paths, proposal), migration 040.
- **API and events:** GET returns frame paths; each frame is a plain file request.
- **UI:** the item page; states: first frame, frames arriving, one frame only.
- **Repo placement:** core marketplace module, web page for the item (path unknown).
- **Dependencies:** MKT-13400.
- **Acceptance:**
  - [ ] No video file.
  - [ ] Eight frames at most.
  - [ ] First frame first.
  - [ ] No retry loop.
  - [ ] Frames dropped on leave.
- **Test plan:** unit (frame count limit), manual script (open the page on a slow connection), check no video request.
- **Sources:** our design.
- **Baseline:** `[ ]` no preview frames exist at commit 37105ab.
- **Arabic and RTL:** A frame is drawn as it was captured and is never mirrored.

### MKT-13402 A preview the publisher supplies

- **Parent / sub-features:** child of MKT-13400, children MKT-13402.1 (the upload), MKT-13402.2 (the check), MKT-13402.3 (limits)
- **What it does:** Lets a publisher attach a short moving preview and keeps it to the app's own rules on size and content.
- **Rules and edge cases:**
  - 1. A publisher attaches a run of stills and the app never accepts a video file or a link to one.
  - 2. The app refuses a frame larger than the app's own limit and says in one line what the limit is.
  - 3. The app checks every frame with the same content check as a screenshot, on the rule in MKT-12500.
  - 4. The app never shows a preview whose frames have not passed the check.
  - 5. The app never takes a preview from another item and never reuses a frame between two items.
  - 6. A publisher who replaces a preview's frames changes what new visitors see and the app never changes a page already built from the item.
  - 7. The app never shows a line about a preview being checked.
- **Data:** items.preview_frames, items.preview_checked_at, migration 040.
- **API and events:** POST `/api/marketplace/items/:id/preview` with frame files; emits `marketplace.item.updated`.
- **UI:** the publisher's item screen; states: uploading, too large, failed check, ready.
- **Repo placement:** core marketplace module `packages/core/src/online/index.ts` (`filterContentSafety`), db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-13400, MKT-13401, MKT-12500.
- **Acceptance:**
  - [ ] No video accepted.
  - [ ] Size limit stated in one line.
  - [ ] Every frame checked.
  - [ ] Unchecked preview hidden.
  - [ ] Replacing frames leaves pages alone.
- **Test plan:** handler test (upload a video, upload an oversized frame), unit (check gate), manual script (replace frames).
- **Sources:** our design.
- **Baseline:** `[ ]` `filterContentSafety` in `packages/core/src/online/index.ts` checks item text and images at commit 37105ab and no preview upload route exists.
- **Arabic and RTL:** The size line is translated and the numbers in it use Arabic numerals under the numbers research file.

### MKT-13403 A preview that fails to draw

- **Parent / sub-features:** child of MKT-13400, children MKT-13403.1 (the fallback), MKT-13403.2 (the words), MKT-13403.3 (limits)
- **What it does:** Keeps an item's page usable when its preview cannot be drawn, without an error box where the design should be.
- **Rules and edge cases:**
  - 1. A preview that fails to draw leaves the item's page whole and the app never shows an error box in its place.
  - 2. The app shows the item's name, its description and its install control as it would, on the rule in MKT-9100.
  - 3. The app never shows a broken image icon, a code or a file name.
  - 4. The app never asks the user to reload the page and never reloads it on its own.
  - 5. The app never reports a failed preview to anyone.
  - 6. An item with no preview at all reads the same way as one whose preview failed, on the rule in MKT-9600.
  - 7. The app never shows a line about a preview that did not draw.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page; states: preview failed, no preview, page whole.
- **Repo placement:** core marketplace module, web page for the item (path unknown).
- **Dependencies:** MKT-13400, MKT-9100, MKT-9600.
- **Acceptance:**
  - [ ] No error box.
  - [ ] Rest of the page intact.
  - [ ] No broken icon or code.
  - [ ] No reload.
  - [ ] Same as no preview.
- **Test plan:** unit (missing frame path), UI (block the frame request), manual script (open an item with a dead frame path).
- **Sources:** our design.
- **Baseline:** `[ ]` no preview exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-13404 What a moving preview never does

- **Parent / sub-features:** child of MKT-13400, children MKT-13404.1 (no sound), MKT-13404.2 (no claim), MKT-13404.3 (limits)
- **What it does:** Keeps a moving preview from standing in for the design, making a claim or costing the user anything.
- **Rules and edge cases:**
  - 1. A moving preview never plays sound and the app never offers a sound control beside it.
  - 2. The app never shows a preview that leaves out part of the design the user would get.
  - 3. The app never uses a preview to show a feature the item does not have.
  - 4. The app never counts a preview being watched as an install, on the rule in MKT-13201.
  - 5. The app never pays for a preview and never charges a publisher for one.
  - 6. The app never shows a preview in a page where the item is installed.
  - 7. The help states in one sentence that a preview is a short look and not the design itself.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** MKT-13400, MKT-13201.
- **Acceptance:**
  - [ ] No sound.
  - [ ] Whole design shown.
  - [ ] No claim beyond the design.
  - [ ] Watching is not an install.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (watch a preview, read the count), check no sound path.
- **Sources:** our design.
- **Baseline:** `[ ]` no preview exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
