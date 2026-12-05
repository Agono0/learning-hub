# 06.338 Page designer: a page whose own pictures the user makes black and white

**Status:** reachable - `packages/core/src/a11y.ts` exists and the import graph reaches it; `packages/core/tests/a11y-wcag.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A picture a reader opens larger is DSG-29400, a picture the user sets as the cover is DSG-31000, and the page's own style lives in `packages/core/src/design-tokens/index.ts`.

### DSG-33800 A page whose own pictures the user makes black and white

- **Parent / sub-features:** child of DSG-29400, children DSG-33800.1 (the setting), DSG-33800.2 (the reader), DSG-33800.3 (limits)
- **What it does:** Shows the page's own pictures in black and white for readers, and never changes the pictures the user uploaded.
- **Rules and edge cases:**
  - 1. A user shows the page's own pictures in black and white, on the rule in DSG-29400.
  - 2. The app never changes the pictures the user uploaded, on the rule in DSG-33804.
  - 3. A user who sets it sees the page as a reader will see it, on the rule in DSG-33800.
  - 4. The app never changes a picture's own words beside it, on the rule in DSG-33800.
  - 5. A reader sees the pictures in black and white and can open them larger, on the rule in DSG-33802.
  - 6. The app never counts a black and white picture as a new file, on the rule in DSG-33804.
  - 7. A user who sets it back sees the pictures in colour, on the rule in DSG-33801.
- **Data:** the page's own picture setting.
- **API and events:** none.
- **UI:** the page; states: black and white.
- **Repo placement:** `packages/core/src/design-tokens/index.ts` for the page's own style.
- **Dependencies:** DSG-29400.
- **Acceptance:**
  - [ ] Pictures in black and white.
  - [ ] Uploads kept.
  - [ ] Reader view shown.
  - [ ] Words kept.
  - [ ] Back to colour works.
- **Test plan:** unit (setting path), manual script (set black and white and open a picture larger).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/design-tokens/index.ts` holds the page's own style at commit 37105ab and no rule covers black and white pictures.
- **Arabic and RTL:** Direction follows each block's own text.

### DSG-33801 A picture that loses its meaning in black and white

- **Parent / sub-features:** child of DSG-33801, children DSG-33801.1 (the picture), DSG-33801.2 (the reader), DSG-33801.3 (limits)
- **What it does:** Keeps a picture the user marks as one that needs colour in colour, and never applies the setting to it.
- **Rules and edge cases:**
  - 1. A user marks one picture as one that needs colour, on the rule in DSG-29400.
  - 2. The app never shows that picture in black and white, on the rule in DSG-33804.
  - 3. A user who marks it sees one plain line that it stays in colour, on the rule in DSG-33801.
  - 4. The app never changes the picture's own file for the mark, on the rule in DSG-33801.
  - 5. A reader sees that picture in colour beside the others, on the rule in DSG-33800.
  - 6. The app never counts the mark as a broken picture, on the rule in DSG-33804.
  - 7. A user who clears the mark sees it black and white again, on the rule in DSG-33801.
- **Data:** each picture's own setting.
- **API and events:** none.
- **UI:** the block menu; states: needs colour.
- **Repo placement:** `packages/core/src/design-tokens/index.ts` for the page's own style.
- **Dependencies:** DSG-33800.
- **Acceptance:**
  - [ ] Marked picture stays colour.
  - [ ] Nothing applied to it.
  - [ ] Line shown.
  - [ ] File kept.
  - [ ] Clearing works.
- **Test plan:** unit (mark path), manual script (mark one picture and read the page).
- **Sources:** our design.
- **Baseline:** no rule covers a picture that loses its meaning in black and white at commit 37105ab.
- **Arabic and RTL:** Direction follows the block's own text.

### DSG-33802 A reader who prints the page in black and white

- **Parent / sub-features:** child of DSG-33800, children DSG-33802.1 (the print), DSG-33802.2 (the reader), DSG-33802.3 (limits)
- **What it does:** Keeps a printed page's pictures readable in black and white, and never prints a picture that turns to a dark block.
- **Rules and edge cases:**
  - 1. A printed page keeps its own pictures readable in black and white, on the rule in DSG-29400.
  - 2. The app never prints a picture as a dark block with no detail, on the rule in DSG-33804.
  - 3. A reader who prints sees one plain line about the printer's own setting, on the rule in DSG-33802.
  - 4. The app never changes the page's own setting for a print, on the rule in DSG-33802.
  - 5. A user who prints the same page sees the same sheets, on the rule in DSG-33800.
  - 6. The app never counts a dark print as a broken picture, on the rule in DSG-33804.
  - 7. A reader who prints in colour sees the pictures in colour, on the rule in DSG-33802.
- **Data:** the page's own picture setting.
- **API and events:** none.
- **UI:** the print preview; states: black and white print.
- **Repo placement:** `packages/core/src/design-tokens/index.ts` for the page's own style.
- **Dependencies:** DSG-33800.
- **Acceptance:**
  - [ ] Pictures readable.
  - [ ] No dark blocks.
  - [ ] Line shown.
  - [ ] Setting kept.
  - [ ] Colour print works.
- **Test plan:** unit (print path), manual script (print the page on a black and white printer).
- **Sources:** our design.
- **Baseline:** no rule covers a reader who prints the page in black and white at commit 37105ab.
- **Arabic and RTL:** Direction follows the page's own text.

### DSG-33803 A cover picture the user keeps in colour

- **Parent / sub-features:** child of DSG-33800, children DSG-33803.1 (the cover), DSG-33803.2 (the reader), DSG-33803.3 (limits)
- **What it does:** Keeps the page's own cover picture in colour while the rest go black and white, and never changes the cover without the user.
- **Rules and edge cases:**
  - 1. A user keeps the page's own cover in colour, on the rule in DSG-29400.
  - 2. The app never changes the cover picture without the user, on the rule in DSG-33804.
  - 3. A user who sets it sees the cover and the rest in plain words, on the rule in DSG-33803.
  - 4. The app never changes a cover's own crop for the setting, on the rule in DSG-33803.
  - 5. A reader sees a colour cover and black and white pictures, on the rule in DSG-33800.
  - 6. The app never counts a colour cover as a broken setting, on the rule in DSG-33804.
  - 7. A user who sets the cover black and white too sees the page plain, on the rule in DSG-33803.
- **Data:** the page's own picture setting.
- **API and events:** none.
- **UI:** the page; states: colour cover.
- **Repo placement:** `packages/core/src/design-tokens/index.ts` for the page's own style.
- **Dependencies:** DSG-33800.
- **Acceptance:**
  - [ ] Cover in colour.
  - [ ] Cover kept.
  - [ ] Both stated.
  - [ ] Crop kept.
  - [ ] Plain page option.
- **Test plan:** unit (cover path), manual script (keep a cover in colour and read the page).
- **Sources:** our design.
- **Baseline:** no rule covers a cover picture kept in colour at commit 37105ab.
- **Arabic and RTL:** Direction follows the page's own text.

### DSG-33804 What black and white pictures never change

- **Parent / sub-features:** child of DSG-33800, children DSG-33804.1 (the limits), DSG-33804.2 (the reader), DSG-33804.3 (limits)
- **What it does:** Keeps the setting a way the page shows its pictures, and never a change to the pictures, their words or the page's readers.
- **Rules and edge cases:**
  - 1. The setting never changes a picture's own file, on the rule in DSG-33804.
  - 2. The setting never changes a picture's own words beside it, on the rule in DSG-33804.
  - 3. The setting never changes who can read the page, on the rule in DSG-33804.
  - 4. The setting never changes what a search finds in the page, on the rule in DSG-27900.
  - 5. The setting never changes the page's own text size, on the rule in `packages/core/src/a11y.ts`.
  - 6. The setting never changes another page the user owns, on the rule in DSG-33804.
  - 7. The setting never changes what the app stores about a reader, on the rule in DSG-33804.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any setting.
- **Repo placement:** `packages/core/src/design-tokens/index.ts` for the page's own style.
- **Dependencies:** DSG-33800.
- **Acceptance:**
  - [ ] Files kept.
  - [ ] Words kept.
  - [ ] Readers kept.
  - [ ] Search kept.
  - [ ] Text size kept.
- **Test plan:** unit (no stored change), manual script (set black and white and compare the pictures).
- **Sources:** our design.
- **Baseline:** no rule covers what black and white pictures never change at commit 37105ab.
- **Arabic and RTL:** Direction independent.
