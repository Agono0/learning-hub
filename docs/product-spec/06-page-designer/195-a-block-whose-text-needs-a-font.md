# 06.195 Page designer: a block whose text needs a font the app does not ship

**Status:** reachable - `apps/web/app/layout.tsx` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The block kinds are DSG-8800, the access states are DSG-4200, and a block's text is stored through `packages/db/src/repos/canvas.ts`.

### DSG-19500 A block whose text needs a font the app does not ship

- **Parent / sub-features:** child of DSG-8800, children DSG-19500.1 (the text), DSG-19500.2 (the device font), DSG-19500.3 (limits)
- **What it does:** Draws a block's text with a font the reader's own device already holds when the app ships none for that script, and never alters the stored text.
- **Rules and edge cases:**
  - 1. A block holding text in a script the shipped fonts lack draws with a device font the reader already has, and the app never replaces a character with a box.
  - 2. The app stores the block's text exactly as typed and never drops or substitutes a character it cannot draw on the current device.
  - 3. The app never fetches a font over the network to draw a block, so a page opened with no connection draws the same text as when it was written.
  - 4. A device with no font at all for the script draws the block in the fallback the platform picks, and the app keeps the block's own height so the page does not jump.
  - 5. The app keeps the block's own direction and letter joins on the device font, and never forces the block to the page's own direction.
  - 6. The block's settings list only the fonts the app ships, and the app never offers a font that exists on the current device alone.
  - 7. When a reader copies the block's text out, the app hands over the characters as stored and never the shapes that were drawn.
- **Data:** the block's text and the font the page names.
- **API and events:** none.
- **UI:** the text block; states: drawn with a device font, drawn with a shipped font.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts` for block text; `apps/web/app/layout.tsx` for the fonts the app ships.
- **Dependencies:** DSG-8800.
- **Acceptance:**
  - [ ] Text drawn.
  - [ ] Characters kept.
  - [ ] No network font.
  - [ ] Height kept.
  - [ ] Copy out unchanged.
- **Test plan:** unit (font fallback choice), manual script (open a page of Arabic text on a device with no Arabic font).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/app/layout.tsx` loads the app's fonts at commit 37105ab and no rule covers a script those fonts lack.
- **Arabic and RTL:** The block keeps its own direction and the device font draws the joins.

### DSG-19501 The line the editor sees about a font

- **Parent / sub-features:** child of DSG-19500, children DSG-19501.1 (the line), DSG-19501.2 (when it goes), DSG-19501.3 (limits)
- **What it does:** Shows one short line in the editor when the current device draws a block's text with a font the app does not ship, and keeps it out of everything a reader sees.
- **Rules and edge cases:**
  - 1. The line names the script and says the device draws it, and the app never names a font file or a font family.
  - 2. The line sits beside the block's own settings and the app never puts it inside the block's text.
  - 3. The line goes away on a device that holds the shipped font, and the app never keeps it as a record of what the device had.
  - 4. A guest view, a printed page and an exported file carry no such line.
  - 5. Two blocks in the same script show the line once for the page and the app never repeats it beside each block.
  - 6. The line never blocks saving, and the block's history stays as if the line were not there, on the rule in DSG-2200.
  - 7. A page whose text the device draws entirely shows no line at all.
- **Data:** none kept.
- **API and events:** none.
- **UI:** the editor beside the block settings; states: shown, hidden.
- **Repo placement:** the editor surface in `apps/web/src/components`; block text from `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-19500, DSG-2200.
- **Acceptance:**
  - [ ] Script named.
  - [ ] No font file named.
  - [ ] Gone on a capable device.
  - [ ] Never in a guest view.
  - [ ] Saving allowed.
- **Test plan:** unit (line shown for a script the device lacks), manual script (open the same page on two devices).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a line about a device font at commit 37105ab; block text lives in `packages/db/src/repos/canvas.ts`.
- **Arabic and RTL:** The line follows the editor's own direction, not the block's.

### DSG-19502 A block whose font the page names

- **Parent / sub-features:** child of DSG-19500, children DSG-19502.1 (the choice), DSG-19502.2 (two blocks), DSG-19502.3 (limits)
- **What it does:** Lets a page name one of the fonts the app ships for a single block, without changing the font of any other block.
- **Rules and edge cases:**
  - 1. The user picks a font for one block and the app never changes the font of a block they did not pick.
  - 2. The page keeps its own font for every block that names none, and the app never writes a font into a block that had none.
  - 3. The font choice is part of the block's own settings, so duplicating the block carries it and the app never applies it to the page.
  - 4. A font the app stops shipping draws the block in the page's own font, and the app keeps the old name in the block's settings so nothing is lost.
  - 5. The app never offers a font that costs money or needs a licence the user must buy.
  - 6. Two blocks in the same font look the same at the same size, and the app never scales one to fit the box.
  - 7. Changing the font is one step the user can undo, on the rule in DSG-11700.
- **Data:** the block's font name.
- **API and events:** none.
- **UI:** the block settings; states: page font, named font, missing font.
- **Repo placement:** `packages/core/src/design-tokens/index.ts` for the font tokens; block settings in `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-19500, DSG-11700.
- **Acceptance:**
  - [ ] One block changed.
  - [ ] Other blocks kept.
  - [ ] Copy carries the font.
  - [ ] Missing font falls back.
  - [ ] Undo works.
- **Test plan:** unit (font choice per block), manual script (set two blocks to two fonts and undo).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/design-tokens/index.ts` holds the font tokens at commit 37105ab and no rule covers a per-block font.
- **Arabic and RTL:** A named font that lacks the block's script falls back the way DSG-19500 says.

### DSG-19503 A block printed where the font is missing

- **Parent / sub-features:** child of DSG-19500, children DSG-19503.1 (the print), DSG-19503.2 (the paper), DSG-19503.3 (limits)
- **What it does:** Prints or exports a block whose text needs a font the app does not ship, without dropping characters and without a line about it.
- **Rules and edge cases:**
  - 1. The printed page draws the block's text with a font the app ships or the device holds, and the app never prints an empty box where a character should be.
  - 2. Where no font on the printing device can draw a character, the app prints the character as stored and never a placeholder mark.
  - 3. The print carries no line about a missing font, on the rule in DSG-19501.
  - 4. The app keeps the block's own width when a fallback font is wider, and never cuts a word to make it fit.
  - 5. A page exported to a file keeps the block's own characters and the app never turns the text into a picture.
  - 6. The app prints the same page the same way twice, and never depends on which device asked for the print.
  - 7. A block the user hid from the page is not printed.
- **Data:** none beyond the page itself.
- **API and events:** none.
- **UI:** the print output; states: shipped font, device font.
- **Repo placement:** `apps/web/app/globals.css` for the print rules; `apps/web/app/layout.tsx` for the fonts.
- **Dependencies:** DSG-19500, DSG-19501.
- **Acceptance:**
  - [ ] Characters printed.
  - [ ] No placeholder mark.
  - [ ] No font line.
  - [ ] No cut words.
  - [ ] Same twice.
- **Test plan:** manual script (print a mixed-script page from two devices), unit (fallback width).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/app/globals.css` holds the print rules at commit 37105ab and no rule covers a font the printing device lacks.
- **Arabic and RTL:** A printed block keeps its own direction and the paper's margin does not flip it.

### DSG-19504 A guest whose device draws the text differently

- **Parent / sub-features:** child of DSG-19500, children DSG-19504.1 (the guest), DSG-19504.2 (the owner), DSG-19504.3 (limits)
- **What it does:** Keeps a guest's reading of a block's text faithful when their device draws it with a different font from the owner's device.
- **Rules and edge cases:**
  - 1. A guest whose device draws the text with another font reads the same characters, and the app never shows the guest a different word.
  - 2. The guest's page keeps its own block order and heights, and the app never reflows a block because a font is wider.
  - 3. The owner is never told which font a guest's device used, on the rule in DSG-4200.
  - 4. A guest link opened on a device with no font for the script still shows the text and the app never refuses the page.
  - 5. The app never sends a font file to a guest's device.
  - 6. A guest who copies text from the page gets the characters as the owner stored them.
  - 7. When the owner changes a block's font, a guest who reloads sees the new font and the app never keeps the old one for them.
- **Data:** none kept about the guest's device.
- **API and events:** none.
- **UI:** the guest view; states: shipped font, device font, no font.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts` for block text; the guest view in `apps/web/src/components`.
- **Dependencies:** DSG-19500, DSG-4200.
- **Acceptance:**
  - [ ] Same characters.
  - [ ] Block order kept.
  - [ ] Owner not told.
  - [ ] Page opens.
  - [ ] No font file sent.
- **Test plan:** unit (guest render with a fallback font), manual script (open a guest link on a device without the script's font).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a guest's device font at commit 37105ab; the access states are in DSG-4200.
- **Arabic and RTL:** The guest view keeps the block's own direction whatever font draws it.
