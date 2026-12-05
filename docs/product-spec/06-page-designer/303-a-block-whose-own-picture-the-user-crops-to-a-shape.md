# 06.303 Page designer: a block whose own picture the user crops to a shape

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A picture the user replaces is DSG-26200, a picture a reader taps to open larger is DSG-29400, and image data lives in `packages/db/src/repos/images.ts`.

### DSG-30300 A block whose own picture the user crops to a shape

- **Parent / sub-features:** child of DSG-29400, children DSG-30300.1 (the crop), DSG-30300.2 (the reader), DSG-30300.3 (limits)
- **What it does:** Cuts a picture to a round or square frame the user picks, and never touches the picture's own stored bytes.
- **Rules and edge cases:**
  - 1. A cropped picture shows the frame the user picked, round or square, on the rule in DSG-29400.
  - 2. The app never changes a picture's own stored bytes for a crop, on the rule in DSG-30304.
  - 3. A user who crops sees the frame before saving, on the rule in DSG-30300.
  - 4. The app never cuts off a face the user has not moved out of the frame, on the rule in DSG-30300.
  - 5. A reader sees the same frame on a phone and on a wide screen, on the rule in DSG-30302.
  - 6. The app never counts a crop as a new picture in the page's own file list, on the rule in DSG-30304.
  - 7. A user who undoes a crop sees the whole picture again, on the rule in DSG-30301.
- **Data:** the picture's own bytes and its frame.
- **API and events:** none.
- **UI:** the block editor; states: cropping.
- **Repo placement:** `packages/db/src/repos/images.ts` for the picture's own bytes.
- **Dependencies:** DSG-29400.
- **Acceptance:**
  - [ ] Frame applied.
  - [ ] Bytes kept.
  - [ ] Frame shown before saving.
  - [ ] Same frame on both screens.
  - [ ] Undo restores the whole picture.
- **Test plan:** unit (frame path), manual script (crop a picture to both frames and open the page).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/images.ts` holds image bytes at commit 37105ab and no rule covers a crop to a shape.
- **Arabic and RTL:** The frame keeps its own shape whatever the page's direction is.

### DSG-30301 A crop the user undoes

- **Parent / sub-features:** child of DSG-30300, children DSG-30301.1 (the undo), DSG-30301.2 (the reader), DSG-30301.3 (limits)
- **What it does:** Brings back the whole picture when the user undoes a crop, and never loses the crop's own position in the undo history.
- **Rules and edge cases:**
  - 1. An undone crop shows the whole picture at its own size, on the rule in DSG-30300.
  - 2. The app never keeps a half crop after an undo, on the rule in DSG-30304.
  - 3. A user who undoes sees the picture return at once in the editor, on the rule in DSG-30301.
  - 4. The app never drops the crop from the page's own undo history, on the rule in DSG-8200.
  - 5. A reader who reloads after an undo sees the whole picture, on the rule in DSG-30300.
  - 6. The app never counts an undo as a second picture, on the rule in DSG-30304.
  - 7. A user who undoes twice sees the frame from before the crop, on the rule in DSG-30301.
- **Data:** the picture's own frame.
- **API and events:** none.
- **UI:** the block editor; states: crop undone.
- **Repo placement:** `packages/db/src/repos/images.ts` for the picture's own bytes.
- **Dependencies:** DSG-30300.
- **Acceptance:**
  - [ ] Whole picture back.
  - [ ] No half crop.
  - [ ] Undo in history.
  - [ ] Whole picture on reload.
  - [ ] Earlier frame reachable.
- **Test plan:** unit (undo path), manual script (crop, undo, reload).
- **Sources:** our design.
- **Baseline:** no rule covers a crop the user undoes at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-30302 A cropped picture on a wide screen

- **Parent / sub-features:** child of DSG-30300, children DSG-30302.1 (the wide frame), DSG-30302.2 (the reader), DSG-30302.3 (limits)
- **What it does:** Keeps a crop's own frame from stretching across a wide screen, and never shows more of the picture than the user framed.
- **Rules and edge cases:**
  - 1. A cropped picture keeps its own frame on a wide screen, on the rule in DSG-30300.
  - 2. The app never stretches a round frame into an oval, on the rule in DSG-30304.
  - 3. A reader on a wide screen sees the same part of the picture as on a phone, on the rule in DSG-30302.
  - 4. The app never shows the parts the user cut away, on the rule in DSG-30302.
  - 5. A user who widens the window sees the frame keep its own proportions, on the rule in DSG-30300.
  - 6. The app never counts a window change as a new crop, on the rule in DSG-30304.
  - 7. A reader who zooms the page sees the frame stay sharp, on the rule in DSG-30302.
- **Data:** the picture's own frame.
- **API and events:** none.
- **UI:** the block; states: wide screen.
- **Repo placement:** `packages/db/src/repos/images.ts` for the picture's own bytes.
- **Dependencies:** DSG-30300.
- **Acceptance:**
  - [ ] Frame kept wide.
  - [ ] No oval.
  - [ ] Same part shown.
  - [ ] Cut parts hidden.
  - [ ] Frame sharp on zoom.
- **Test plan:** unit (wide path), manual script (crop a picture and open the page on a wide screen).
- **Sources:** our design.
- **Baseline:** no rule covers a cropped picture on a wide screen at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-30303 A crop on a picture a reader downloads

- **Parent / sub-features:** child of DSG-30300, children DSG-30303.1 (the download), DSG-30303.2 (the reader), DSG-30303.3 (limits)
- **What it does:** Saves the picture as the user framed it when a reader downloads it, and never saves the parts the user cut away.
- **Rules and edge cases:**
  - 1. A downloaded picture comes out as the user framed it, on the rule in DSG-30300.
  - 2. The app never saves the parts the user cut away in a download, on the rule in DSG-30304.
  - 3. A reader who downloads sees the frame they saw on the page, on the rule in DSG-30303.
  - 4. The app never changes a picture's own kind for a download, on the rule in DSG-30303.
  - 5. A user who framed a round picture sees a square file with the corners filled plainly, on the rule in DSG-30300.
  - 6. The app never counts a download as a page view, on the rule in DSG-30304.
  - 7. A reader whose download fails sees one plain line and can try again, on the rule in DSG-30101.
- **Data:** the picture's own bytes and its frame.
- **API and events:** none.
- **UI:** the block; states: downloaded.
- **Repo placement:** `packages/db/src/repos/images.ts` for the picture's own bytes.
- **Dependencies:** DSG-30300.
- **Acceptance:**
  - [ ] Frame respected.
  - [ ] Cut parts absent.
  - [ ] Same frame as on the page.
  - [ ] Kind unchanged.
  - [ ] Retry offered.
- **Test plan:** unit (download path), manual script (download a cropped picture and open the file).
- **Sources:** our design.
- **Baseline:** no rule covers a crop on a picture a reader downloads at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-30304 What a crop never changes

- **Parent / sub-features:** child of DSG-30300, children DSG-30304.1 (the limits), DSG-30304.2 (the reader), DSG-30304.3 (limits)
- **What it does:** Keeps a crop a frame on a picture, and never a change to its bytes or to the page around it.
- **Rules and edge cases:**
  - 1. A crop never changes a picture's own stored bytes, on the rule in DSG-30304.
  - 2. A crop never changes a picture's own words for a reader who cannot see it, on the rule in DSG-29000.
  - 3. A crop never changes the block's own position on the page, on the rule in DSG-30304.
  - 4. A crop never changes what a search finds in the page beyond the picture's own words, on the rule in DSG-27900.
  - 5. A crop never changes the page's own style, on the rule in `packages/core/src/design-tokens/index.ts`.
  - 6. A crop never changes another block's own picture, on the rule in DSG-30304.
  - 7. A crop never changes what the app stores about the reader, on the rule in DSG-30304.
- **Data:** none.
- **API and events:** none.
- **UI:** the block; states: any frame.
- **Repo placement:** `packages/db/src/repos/images.ts` for the picture's own bytes.
- **Dependencies:** DSG-30300.
- **Acceptance:**
  - [ ] Bytes kept.
  - [ ] Words kept.
  - [ ] Position kept.
  - [ ] Search limited to the words.
  - [ ] Other blocks kept.
- **Test plan:** unit (no stored change), manual script (crop a picture and compare the stored bytes before and after).
- **Sources:** our design.
- **Baseline:** no rule covers what a crop never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
