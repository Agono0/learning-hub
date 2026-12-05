# 06.294 Page designer: a block whose own picture opens larger when a reader taps it

**Status:** reachable - `packages/core/src/a11y.ts` exists and the import graph reaches it; `packages/core/tests/a11y-wcag.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. An image wider than its block is DSG-11700, a block's crop and focal point is DSG-6400, and image data lives in `packages/db/src/repos/images.ts`.

### DSG-29400 A block whose own picture opens larger when a reader taps it

- **Parent / sub-features:** child of DSG-11700, children DSG-29400.1 (the open), DSG-29400.2 (the reader), DSG-29400.3 (limits)
- **What it does:** Opens a picture at its own full size when a reader taps it, and never makes the page jump when it closes.
- **Rules and edge cases:**
  - 1. A tapped picture opens at its own full size over the page, on the rule in DSG-11700.
  - 2. The app never makes the page jump when the picture closes, on the rule in DSG-29404.
  - 3. A reader who opens a picture can close it with the same tap, on the rule in DSG-29400.
  - 4. The app never loads a bigger copy of a picture the reader did not open, on the rule in DSG-28900.
  - 5. A reader on a phone sees the picture fit the screen at its own proportions, on the rule in DSG-29400.
  - 6. The app never counts an open picture as a page view of its own, on the rule in DSG-29404.
  - 7. A reader who opens a picture sees the words of the page behind it dim, on the rule in DSG-29402.
- **Data:** the picture and its own full size file.
- **API and events:** none.
- **UI:** the page; states: picture open.
- **Repo placement:** `packages/db/src/repos/images.ts` for the picture's own files.
- **Dependencies:** DSG-11700.
- **Acceptance:**
  - [ ] Opens at full size.
  - [ ] No page jump on close.
  - [ ] Closes with a tap.
  - [ ] Nothing bigger loaded early.
  - [ ] Fits the phone.
- **Test plan:** unit (open path), manual script (tap a picture and close it on a phone).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/images.ts` holds the picture's own files at commit 37105ab and no rule covers opening a picture larger.
- **Arabic and RTL:** The picture's own controls sit on the side the page's own direction starts from.

### DSG-29401 A picture that has no larger copy

- **Parent / sub-features:** child of DSG-29400, children DSG-29401.1 (the small file), DSG-29401.2 (the reader), DSG-29401.3 (limits)
- **What it does:** Opens a picture at the size the user uploaded when there is no larger copy, and never stretches it past its own pixels.
- **Rules and edge cases:**
  - 1. A picture with no larger copy opens at the size it was uploaded, on the rule in DSG-29400.
  - 2. The app never stretches a picture past its own pixels, on the rule in DSG-29404.
  - 3. A reader who opens a small picture sees it sharp rather than big, on the rule in DSG-29401.
  - 4. The app never shows a blurred picture to fill the screen, on the rule in DSG-29401.
  - 5. A user who uploads a larger copy sees the picture open bigger, on the rule in DSG-29400.
  - 6. The app never counts a small picture as broken, on the rule in DSG-29404.
  - 7. A reader who zooms the page sees the picture keep its own pixels, on the rule in DSG-29401.
- **Data:** the picture and its own files.
- **API and events:** none.
- **UI:** the page; states: no larger copy.
- **Repo placement:** `packages/db/src/repos/images.ts` for the picture's own files.
- **Dependencies:** DSG-29400.
- **Acceptance:**
  - [ ] Opens at its own size.
  - [ ] Nothing stretched.
  - [ ] Sharp, not blurred.
  - [ ] Bigger after an upload.
  - [ ] Not counted as broken.
- **Test plan:** unit (small file path), manual script (open a 200 pixel picture on a phone).
- **Sources:** our design.
- **Baseline:** no rule covers a picture that has no larger copy at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-29402 A picture a reader opens with a keyboard

- **Parent / sub-features:** child of DSG-29400, children DSG-29402.1 (the keyboard), DSG-29402.2 (the reader), DSG-29402.3 (limits)
- **What it does:** Opens a picture from the keyboard, and never traps a reader inside the open picture.
- **Rules and edge cases:**
  - 1. A picture opens with the enter key when a reader has it selected, on the rule in `packages/core/src/a11y.ts`.
  - 2. The app never traps a reader inside an open picture, on the rule in DSG-29404.
  - 3. A reader who opens it with the keyboard sees where the focus went, on the rule in DSG-20000.
  - 4. The app never loses the reader's own place in the page on close, on the rule in DSG-29402.
  - 5. A reader who presses escape sees the picture close, on the rule in DSG-29400.
  - 6. The app never counts a keyboard open as a different kind of open, on the rule in DSG-29404.
  - 7. A reader who tabs past the picture sees the next block, on the rule in DSG-29402.
- **Data:** the picture and the page's own focus order.
- **API and events:** none.
- **UI:** the page; states: keyboard open.
- **Repo placement:** `packages/core/src/a11y.ts` for the reader's own focus.
- **Dependencies:** DSG-29400.
- **Acceptance:**
  - [ ] Opens on enter.
  - [ ] No trap.
  - [ ] Focus shown.
  - [ ] Place kept on close.
  - [ ] Escape closes.
- **Test plan:** unit (keyboard path), manual script (open a picture with the keyboard and tab away).
- **Sources:** our design.
- **Baseline:** no rule covers a picture a reader opens with a keyboard at commit 37105ab.
- **Arabic and RTL:** Direction follows the page's own text.

### DSG-29403 A picture the user sets not to open

- **Parent / sub-features:** child of DSG-29400, children DSG-29403.1 (the setting), DSG-29403.2 (the reader), DSG-29403.3 (limits)
- **What it does:** Lets a user keep a picture from opening larger, and never makes a reader think it will open.
- **Rules and edge cases:**
  - 1. A picture set not to open stays as it is when tapped, on the rule in DSG-29400.
  - 2. The app never shows a reader a sign that a picture will open when it will not, on the rule in DSG-29404.
  - 3. A user who sets it sees the setting on the picture's own block, on the rule in DSG-29403.
  - 4. The app never applies that setting to the user's other pictures, on the rule in DSG-29403.
  - 5. A reader who taps it sees nothing happen, on the rule in DSG-29400.
  - 6. The app never counts a tap on it as a page interaction, on the rule in DSG-29404.
  - 7. A user who turns the setting back on sees it open as any other, on the rule in DSG-29403.
- **Data:** the picture and its setting.
- **API and events:** none.
- **UI:** the page; states: picture will not open.
- **Repo placement:** `packages/db/src/repos/images.ts` for the picture's own files.
- **Dependencies:** DSG-29400.
- **Acceptance:**
  - [ ] Stays as it is.
  - [ ] No sign it will open.
  - [ ] Setting on the block.
  - [ ] Other pictures unaffected.
  - [ ] Opens when back on.
- **Test plan:** unit (setting path), manual script (set a picture not to open and tap it).
- **Sources:** our design.
- **Baseline:** no rule covers a picture the user sets not to open at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-29404 What an open picture never changes

- **Parent / sub-features:** child of DSG-29400, children DSG-29404.1 (the limits), DSG-29404.2 (the reader), DSG-29404.3 (limits)
- **What it does:** Keeps an open picture a way of looking closer, and never a change to the page or to what the reader was doing.
- **Rules and edge cases:**
  - 1. An open picture never changes the page's own blocks or their order, on the rule in DSG-28500.
  - 2. An open picture never changes the picture's own file or crop, on the rule in DSG-6400.
  - 3. An open picture never changes the reader's own place in the page, on the rule in DSG-29404.
  - 4. An open picture never changes what a search finds in the page, on the rule in DSG-27900.
  - 5. An open picture never changes the page's own style, on the rule in `packages/core/src/design-tokens/index.ts`.
  - 6. An open picture never changes what the app stores about the reader, on the rule in DSG-29404.
  - 7. An open picture never changes what a printed copy of the page shows, on the rule in DSG-24300.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any open picture.
- **Repo placement:** `packages/db/src/repos/images.ts` for the picture's own files.
- **Dependencies:** DSG-29400.
- **Acceptance:**
  - [ ] Blocks kept.
  - [ ] Picture kept.
  - [ ] Place kept.
  - [ ] Search unchanged.
  - [ ] Print unchanged.
- **Test plan:** unit (no stored change), manual script (open and close a picture and compare the page).
- **Sources:** our design.
- **Baseline:** no rule covers what an open picture never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
