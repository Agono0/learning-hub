# 07.165 Design marketplace: a listing whose preview is a video

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. What a screenshot may show is MKT-12500 and a preview that moves is MKT-13400. Listings are read through `packages/db/src/repos/online.ts`.

### MKT-16500 A listing whose preview is a video

- **Parent / sub-features:** child of MKT-13400, children MKT-16500.1 (the video), MKT-16500.2 (the page), MKT-16500.3 (limits)
- **What it does:** Shows a listing's video preview without playing it, playing sound or costing the reader data unasked.
- **Rules and edge cases:**
  - 1. A video preview shows a still frame and the app never plays it until the reader asks.
  - 2. The app never plays a video's sound and the app never starts a video on its own.
  - 3. The app keeps the video's own length in the corner and the app never loops it silently.
  - 4. The app never downloads the whole video before the reader plays it.
  - 5. The app never counts a still frame as a view of the video.
  - 6. The app never shows a line about a video preview.
  - 7. A reader who cannot play video sees the still frame and its own description and the app never shows an empty frame, on the rule in MKT-4500.
- **Data:** item media with a kind per entry.
- **API and events:** none.
- **UI:** the item page; states: still frame, playing.
- **Repo placement:** core marketplace module `packages/core/src/online/index.ts`, web item page (path unknown at 37105ab).
- **Dependencies:** MKT-13400, MKT-12500, MKT-4500.
- **Acceptance:**
  - [ ] Still frame shown.
  - [ ] No autoplay.
  - [ ] No sound.
  - [ ] Not downloaded whole.
  - [ ] Description shown instead.
- **Test plan:** UI (a video listing), manual script (open a listing with a video preview).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/online.ts` holds item screenshots at commit 37105ab and no rule covers a video preview.
- **Arabic and RTL:** The still frame keeps its own direction and the app never mirrors a video's content.

### MKT-16501 A video the reader plays

- **Parent / sub-features:** child of MKT-16500, children MKT-16501.1 (the play), MKT-16501.2 (the page), MKT-16501.3 (limits)
- **What it does:** Keeps a played video's sound under the reader's control and its place on the page steady.
- **Rules and edge cases:**
  - 1. A video the reader plays starts without sound and the app never starts with the sound on.
  - 2. The app stops the video when the reader scrolls it out of view and the app never keeps it playing.
  - 3. The app keeps the reader's place on the page when the video plays and the app never jumps the page.
  - 4. The app never plays a second video while one is playing.
  - 5. The app keeps the install button reachable while a video plays and the app never covers it.
  - 6. The app never shows a line about a video.
  - 7. The app keeps the video's own length and its place in the item's media order, on the rule in MKT-8700.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page; states: playing, stopped.
- **Repo placement:** core marketplace module, web item page (path unknown).
- **Dependencies:** MKT-16500, MKT-8700.
- **Acceptance:**
  - [ ] Starts muted.
  - [ ] Stops off screen.
  - [ ] Page place kept.
  - [ ] One video at a time.
  - [ ] Install button reachable.
- **Test plan:** UI (playing a video), manual script (play a preview and scroll away).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers playing a listing's video at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-16502 A video preview on a slow connection

- **Parent / sub-features:** child of MKT-16500, children MKT-16502.1 (the wait), MKT-16502.2 (the words), MKT-16502.3 (limits)
- **What it does:** Keeps a listing usable while its video preview is still arriving.
- **Rules and edge cases:**
  - 1. A listing whose video is still arriving shows its still frame and the app never shows a blank frame.
  - 2. The app keeps the page's own height so the listing does not jump when the video arrives, on the rule in MKT-16400.
  - 3. The app says in one line that the video is not ready when the reader taps play and the app never shows an error.
  - 4. The app never starts the video at a lower quality without the reader's choice.
  - 5. The app never loads the video before the reader plays it, on the rule in MKT-16500.
  - 6. The app never shows a line about a slow video.
  - 7. The app keeps the item's facts and its install button working while the video waits.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page; states: video waiting, ready.
- **Repo placement:** core marketplace module, web item page (path unknown).
- **Dependencies:** MKT-16500, MKT-16400.
- **Acceptance:**
  - [ ] Still frame shown.
  - [ ] Page height kept.
  - [ ] One line on a failed play.
  - [ ] Facts usable.
  - [ ] No line shown.
- **Test plan:** UI (a throttled video), manual script (tap play on a slow connection).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a video still arriving at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-16503 A video preview the publisher replaces

- **Parent / sub-features:** child of MKT-16500, children MKT-16503.1 (the replace), MKT-16503.2 (the reader), MKT-16503.3 (limits)
- **What it does:** Shows the current video to a reader whose page holds an older one.
- **Rules and edge cases:**
  - 1. A replaced video shows its new still frame on the reader's next load and the app never keeps the old one.
  - 2. The app keeps the reader's place on the page and the app never resets it for a replacement.
  - 3. The app never shows both videos on one listing.
  - 4. The app never reorders the listing's media for a replacement, on the rule in MKT-8700.
  - 5. The app never tells the reader that a video changed.
  - 6. The app never counts a replacement as a new video in the listing's media count.
  - 7. The app keeps the reader's saved item and their note, on the rule in MKT-9500.
- **Data:** item media by position.
- **API and events:** the publisher's media write replaces one position.
- **UI:** the item page; states: old video, new video.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-16500, MKT-8700, MKT-9500.
- **Acceptance:**
  - [ ] New still frame shown.
  - [ ] Place kept.
  - [ ] One video only.
  - [ ] Order kept.
  - [ ] Not counted as new.
- **Test plan:** unit (replace a video), manual script (replace a video while a reader has the page open).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers replacing a video at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-16504 What a video preview never does

- **Parent / sub-features:** child of MKT-16500, children MKT-16504.1 (no proof), MKT-16504.2 (no report), MKT-16504.3 (limits)
- **What it does:** Keeps a video from installing anything, proving anything or reporting the reader.
- **Rules and edge cases:**
  - 1. A video preview never installs the item and the app never installs from a tap on the video.
  - 2. The app never reads text out of a video to fill a listing's name or description.
  - 3. The app never shows a video as proof of an item's rating or its install count, on the rule in MKT-6100.
  - 4. The app never reports how long a reader watched a video.
  - 5. The app never tells a publisher which reader played their video.
  - 6. The app never plays a withdrawn item's video, on the rule in MKT-9900.
  - 7. The help states in one sentence that a video shows a design as its publisher recorded it.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** MKT-16500, MKT-6100, MKT-9900.
- **Acceptance:**
  - [ ] Nothing installed from a video.
  - [ ] No text read out.
  - [ ] No proof shown.
  - [ ] Nothing reported.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (play a video and read the item's count).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a video preview may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
