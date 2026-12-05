# 06.376 Page designer: a picture a reader can zoom into

**Status:** reachable - `packages/core/src/a11y.ts` exists and the import graph reaches it; `packages/core/tests/a11y-wcag.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A picture the user crops is DSG-35500, a caption under a picture is DSG-36100, and page blocks live in `packages/db/src/repos/canvas.ts`.

### DSG-37600 A picture a reader can zoom into

- **Parent / sub-features:** child of DSG-35500, children DSG-37600.1 (the zoom), DSG-37600.2 (the reader), DSG-37600.3 (limits)
- **What it does:** Lets a reader open a picture large enough to read its detail, and never loads the large copy for everyone who scrolls past.
- **Rules and edge cases:**
  - 1. A reader opens a picture large, on the rule in DSG-35500.
  - 2. The app never loads a large copy for a reader who only scrolls past, on the rule in DSG-37604.
  - 3. A reader who opens one sees the detail they came for, on the rule in DSG-37600.
  - 4. The app never changes the picture's own file for the zoom, on the rule in DSG-37600.
  - 5. A reader who closes it sees the page where they were, on the rule in DSG-37602.
  - 6. The app never counts the large copy as a second picture, on the rule in DSG-37604.
  - 7. A reader who zooms twice sees the same detail, on the rule in DSG-37601.
- **Data:** the picture's own file.
- **API and events:** none.
- **UI:** the page; states: picture open large.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-35500.
- **Acceptance:**
  - [ ] Opens large.
  - [ ] Nothing loaded early.
  - [ ] Detail readable.
  - [ ] File kept.
  - [ ] Closing keeps place.
- **Test plan:** unit (zoom path), manual script (open a small diagram large).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` stores page blocks at commit 37105ab and no rule covers zooming into a picture.
- **Arabic and RTL:** The zoom keeps the picture's own direction.

### DSG-37601 A picture too small to read when it opens large

- **Parent / sub-features:** child of DSG-37600, children DSG-37601.1 (the small source), DSG-37601.2 (the user), DSG-37601.3 (limits)
- **What it does:** Says plainly when a picture's own file is too small to read large, and never stretches it into a blur.
- **Rules and edge cases:**
  - 1. A small file too small to read says so plainly, on the rule in DSG-35500.
  - 2. The app never stretches a picture into a blur, on the rule in DSG-37604.
  - 3. A user who looks sees the size named, on the rule in DSG-37601.
  - 4. The app never changes the picture's own file for the line, on the rule in DSG-37601.
  - 5. A reader who looks sees the picture at its own size, on the rule in DSG-37600.
  - 6. The app never counts the small file as a fault in the page, on the rule in DSG-37604.
  - 7. A user who replaces the file sees the line go, on the rule in DSG-37601.
- **Data:** the picture's own file.
- **API and events:** none.
- **UI:** the picture; states: too small.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-37600.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Nothing blurred.
  - [ ] Size named.
  - [ ] File kept.
  - [ ] Replacing works.
- **Test plan:** unit (small source path), manual script (open a 200 pixel picture large).
- **Sources:** our design.
- **Baseline:** no rule covers a picture too small to read when opened large at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-37602 A reader who zooms on a phone with a screen reader

- **Parent / sub-features:** child of DSG-37600, children DSG-37602.1 (the reader), DSG-37602.2 (the reader), DSG-37602.3 (limits)
- **What it does:** Keeps a zoomed picture inside a screen reader's own reach, and never traps a reader inside it.
- **Rules and edge cases:**
  - 1. A zoomed picture stays inside the reader's reach, on the rule in DSG-35800.
  - 2. The app never traps a reader inside a zoomed picture, on the rule in DSG-37604.
  - 3. A reader who closes it hears the page named again, on the rule in DSG-37602.
  - 4. The app never changes the picture's own words for the reader, on the rule in DSG-37602.
  - 5. A reader who moves on hears the next block, on the rule in DSG-37600.
  - 6. The app never counts the zoom as a new page, on the rule in DSG-37604.
  - 7. A reader who opens another picture hears that one's own words, on the rule in DSG-37602.
- **Data:** the picture's own file.
- **API and events:** none.
- **UI:** the picture; states: read aloud while zoomed.
- **Repo placement:** `packages/core/src/a11y.ts` for reader state.
- **Dependencies:** DSG-37600.
- **Acceptance:**
  - [ ] Nothing trapped.
  - [ ] Page named on close.
  - [ ] Words kept.
  - [ ] Next block heard.
  - [ ] Second picture works.
- **Test plan:** unit (reader path), manual script (zoom a picture with a screen reader on).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/a11y.ts` covers reader state at commit 37105ab and no rule covers a zoomed picture read aloud.
- **Arabic and RTL:** The picture reads in its own direction.

### DSG-37603 A picture a reader wants to download

- **Parent / sub-features:** child of DSG-37600, children DSG-37603.1 (the download), DSG-37603.2 (the reader), DSG-37603.3 (limits)
- **What it does:** Lets a reader download a picture the user allows, and never hands out a picture the user kept in.
- **Rules and edge cases:**
  - 1. A reader downloads a picture the user allows, on the rule in DSG-35500.
  - 2. The app never hands out a picture the user kept in, on the rule in DSG-37604.
  - 3. A user who allows it sees the setting named, on the rule in DSG-37603.
  - 4. The app never changes the picture's own file for the download, on the rule in DSG-37603.
  - 5. A reader who downloads sees the file they saw, on the rule in DSG-37600.
  - 6. The app never counts the download as a copy of the page, on the rule in DSG-37604.
  - 7. A user who turns it off sees the download gone, on the rule in DSG-37603.
- **Data:** the picture's own file.
- **API and events:** none.
- **UI:** the picture; states: downloadable.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-37600.
- **Acceptance:**
  - [ ] Allowed ones download.
  - [ ] Kept-in ones do not.
  - [ ] Setting named.
  - [ ] File kept.
  - [ ] Turning off works.
- **Test plan:** unit (download path), manual script (download an allowed picture and a kept-in one).
- **Sources:** our design.
- **Baseline:** no rule covers downloading a picture from a page at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-37604 What a zoom never changes

- **Parent / sub-features:** child of DSG-37600, children DSG-37604.1 (the limits), DSG-37604.2 (the reader), DSG-37604.3 (limits)
- **What it does:** Keeps a zoom a way a reader looks at a picture, and never a change to the picture, the page or the user's file.
- **Rules and edge cases:**
  - 1. A zoom never changes the picture's own file, on the rule in DSG-37604.
  - 2. A zoom never changes the picture's own crop, on the rule in DSG-35500.
  - 3. A zoom never changes the page's own block order, on the rule in DSG-37604.
  - 4. A zoom never changes the picture's own caption, on the rule in DSG-36100.
  - 5. A zoom never changes the page's own tokens, on the rule in DSG-28200.
  - 6. A zoom never changes another reader's own view, on the rule in DSG-37604.
  - 7. A zoom never changes what a reader's own search finds, on the rule in DSG-37604.
- **Data:** none.
- **API and events:** none.
- **UI:** the picture; states: any zoom.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-37600.
- **Acceptance:**
  - [ ] File kept.
  - [ ] Crop kept.
  - [ ] Order kept.
  - [ ] Caption kept.
  - [ ] Other views kept.
- **Test plan:** unit (no stored change), manual script (zoom a picture and compare the page).
- **Sources:** our design.
- **Baseline:** no rule covers what a zoom never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
