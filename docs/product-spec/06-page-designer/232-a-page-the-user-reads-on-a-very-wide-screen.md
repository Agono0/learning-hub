# 06.232 Page designer: a page the user reads on a very wide screen

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A page in a narrow window is DSG-12200, the page's own width is DSG-14500, and the page's styles are in `apps/web/app/globals.css`.

### DSG-23200 A page the user reads on a very wide screen

- **Parent / sub-features:** child of DSG-14500, children DSG-23200.1 (the width), DSG-23200.2 (the reader), DSG-23200.3 (limits)
- **What it does:** Keeps a page's text a comfortable width on a very wide screen, and never stretches a line across the whole screen.
- **Rules and edge cases:**
  - 1. A page's own text stops growing at a width the reader can follow and the app never stretches it further, on the rule in DSG-14500.
  - 2. The app never changes the page's own blocks' order to fill the space.
  - 3. A wide screen shows the page's own blocks at the same place they hold on a laptop, on the rule in DSG-22000.
  - 4. The app never puts a second page beside the first on its own.
  - 5. A reader who makes the window wider keeps their own place in the page.
  - 6. The app never cuts a block's own text at the wider width, on the rule in DSG-16100.
  - 7. A page printed from a wide screen prints the same as from a narrow one, on the rule in DSG-20104.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the page; states: wide, narrow.
- **Repo placement:** `apps/web/app/globals.css` for the page's width; `apps/web/src/components` for the page.
- **Dependencies:** DSG-14500.
- **Acceptance:**
  - [ ] Text width capped.
  - [ ] Order unchanged.
  - [ ] Same place as on a laptop.
  - [ ] No second page.
  - [ ] Print unchanged.
- **Test plan:** unit (width rule), manual script (open a page on a very wide screen).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/app/globals.css` holds the page's width at commit 37105ab and no rule covers a very wide screen.
- **Arabic and RTL:** The capped text follows the page's own direction.

### DSG-23201 A wide screen and a page's own images

- **Parent / sub-features:** child of DSG-23200, children DSG-23201.1 (the images), DSG-23201.2 (the reader), DSG-23201.3 (limits)
- **What it does:** Keeps an image at a size the page can hold on a wide screen, and never blows it up past its own pixels.
- **Rules and edge cases:**
  - 1. An image grows no further than its own pixels and the app never blurs it to fill the screen, on the rule in DSG-11803.
  - 2. The app never crops an image to fit a wide screen, on the rule in DSG-23200.
  - 3. A reader who opens an image sees it at its own size, on the rule in DSG-22401.
  - 4. The app never loads an image's own larger version before the reader asks, on the rule in DSG-11803.
  - 5. A page whose images are small shows them at their own size with the text's own width, on the rule in DSG-14500.
  - 6. The app never puts two images side by side without the user's own columns, on the rule in DSG-22000.
  - 7. The app never shows an image's own file name on a wide screen.
- **Data:** the page's own images.
- **API and events:** none.
- **UI:** the page; states: wide.
- **Repo placement:** `packages/db/src/repos/images.ts` for the images; `apps/web/app/globals.css` for the width.
- **Dependencies:** DSG-23200.
- **Acceptance:**
  - [ ] No upscaling past pixels.
  - [ ] No crop.
  - [ ] Own size on open.
  - [ ] No early load.
  - [ ] No side by side.
- **Test plan:** unit (image width), manual script (open a page with a small image on a wide screen).
- **Sources:** our design.
- **Baseline:** no rule covers a page's images on a wide screen at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-23202 A wide screen with two pages open

- **Parent / sub-features:** child of DSG-23200, children DSG-23202.1 (the windows), DSG-23202.2 (the reader), DSG-23202.3 (limits)
- **What it does:** Lets a reader keep two pages open side by side themselves, and never opens a second page for them.
- **Rules and edge cases:**
  - 1. Two pages a reader puts side by side each keep their own width and the app never merges them, on the rule in DSG-23200.
  - 2. The app never opens a second page on its own, on the rule in DSG-17500.
  - 3. A page open in two windows shows the same blocks in both, on the rule in DSG-5700.
  - 4. The app never shows one window's own scroll place in the other, on the rule in DSG-21900.
  - 5. A block the reader changes in one window shows changed in the other when they look at it again, on the rule in DSG-7000.
  - 6. The app never keeps a window's own page open after the reader closes it.
  - 7. A reader who moves a block in one window sees the page's own order in the other, on the rule in DSG-21101.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the page; states: two windows.
- **Repo placement:** `apps/web/src/components` for the page; `apps/web/src/lib/query-keys.ts` for its cache.
- **Dependencies:** DSG-23200.
- **Acceptance:**
  - [ ] Each keeps its width.
  - [ ] Nothing opens by itself.
  - [ ] Same blocks both.
  - [ ] Scroll places apart.
  - [ ] Changes show.
- **Test plan:** unit (cache keys), manual script (open a page in two windows and change a block).
- **Sources:** our design.
- **Baseline:** no rule covers two pages on a wide screen at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-23203 A wide screen and the page's own outline

- **Parent / sub-features:** child of DSG-23200, children DSG-23203.1 (the outline), DSG-23203.2 (the reader), DSG-23203.3 (limits)
- **What it does:** Keeps the page's outline in place on a wide screen, and never widens the page's own text to make room for it.
- **Rules and edge cases:**
  - 1. A wide screen shows the outline beside the page and the app never narrows the page's own text to fit it, on the rule in DSG-14500.
  - 2. The app never opens the outline on a wide screen when the reader closed it, on the rule in DSG-22800.
  - 3. A reader who scrolls keeps the outline where it is.
  - 4. The app never shows the outline twice on a wide screen.
  - 5. A page with no headings shows no outline on a wide screen, on the rule in DSG-22800.
  - 6. The app never puts the outline over the page's own text on a wide screen.
  - 7. A reader who turns a laptop's screen sees the outline follow the page's own width, on the rule in DSG-23200.
- **Data:** the page's own headings.
- **API and events:** none.
- **UI:** the page; states: wide with outline.
- **Repo placement:** `apps/web/src/components` for the outline.
- **Dependencies:** DSG-23200.
- **Acceptance:**
  - [ ] Outline beside.
  - [ ] Text not narrowed.
  - [ ] Stays closed if closed.
  - [ ] Shown once.
  - [ ] Never over text.
- **Test plan:** unit (outline placement), manual script (open a long page on a wide screen).
- **Sources:** our design.
- **Baseline:** no rule covers the outline on a wide screen at commit 37105ab.
- **Arabic and RTL:** The outline sits on the side the app's direction puts it.

### DSG-23204 What a wide screen never changes

- **Parent / sub-features:** child of DSG-23200, children DSG-23204.1 (the limits), DSG-23204.2 (the reader), DSG-23204.3 (limits)
- **What it does:** Keeps a screen's own size a fact about the reader's device, and never a change to the page or to what another reader sees.
- **Rules and edge cases:**
  - 1. A wide screen never changes a page's own blocks, their order, or their text, on the rule in DSG-21101.
  - 2. A wide screen never changes the page's own width for another reader, on the rule in DSG-14500.
  - 3. A wide screen never changes what a copy or a printout holds, on the rule in DSG-20104.
  - 4. A wide screen never changes the page's own history, on the rule in DSG-4300.
  - 5. A wide screen never changes the page's own count of words, on the rule in DSG-16104.
  - 6. A wide screen never changes a block's own appearance, on the rule in DSG-9200.
  - 7. A wide screen never changes what a guest sees, on the rule in DSG-21503.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any screen.
- **Repo placement:** `apps/web/app/globals.css` for the page's width.
- **Dependencies:** DSG-23200.
- **Acceptance:**
  - [ ] Blocks untouched.
  - [ ] Others' width unchanged.
  - [ ] Print unchanged.
  - [ ] Count unchanged.
  - [ ] Guest view unchanged.
- **Test plan:** unit (no stored change), manual script (read a page on a wide screen and on a laptop).
- **Sources:** our design.
- **Baseline:** no rule covers what a wide screen never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
