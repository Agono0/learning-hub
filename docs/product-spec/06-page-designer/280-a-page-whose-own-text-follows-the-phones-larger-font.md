# 06.280 Page designer: a page whose own text follows the phone's larger font

**Status:** reachable - `packages/core/src/design-tokens/index.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A page viewed at a larger zoom is DSG-11400, keeping a block's text readable is DSG-9300, and page styles come from `packages/core/src/design-tokens/index.ts`.

### DSG-28000 A page whose own text follows the phone's larger font

- **Parent / sub-features:** child of DSG-9300, children DSG-28000.1 (the larger font), DSG-28000.2 (the user), DSG-28000.3 (limits)
- **What it does:** Grows a page's text with the phone's own font size setting, and never shrinks a block below what its own words need.
- **Rules and edge cases:**
  - 1. A page's text follows the phone's own font size, on the rule in DSG-9300.
  - 2. The app never keeps a block's own text at the smaller size when the phone is set larger, on the rule in DSG-28004.
  - 3. A user who sets a larger font sees the page's blocks grow, on the rule in DSG-28000.
  - 4. The app never cuts a block's own words off when the text grows, on the rule in DSG-28004.
  - 5. A user who sets the largest font sees the page still read in order, on the rule in DSG-28000.
  - 6. The app never changes the page's own font tokens through the phone's setting, on the rule in `packages/core/src/design-tokens/index.ts`.
  - 7. A user who sets the phone back sees the page as it was, on the rule in DSG-28000.
- **Data:** the page's own text and the phone's own setting.
- **API and events:** none.
- **UI:** the page; states: larger font.
- **Repo placement:** `packages/core/src/design-tokens/index.ts` for the page's own text sizes.
- **Dependencies:** DSG-9300.
- **Acceptance:**
  - [ ] Text grows.
  - [ ] Nothing cut off.
  - [ ] Order kept.
  - [ ] Tokens kept.
  - [ ] Back as before.
- **Test plan:** unit (font path), manual script (set the phone's font to its largest and open a page).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/design-tokens/index.ts` holds the page's own text sizes at commit 37105ab and no rule covers the phone's larger font.
- **Arabic and RTL:** A larger font grows a right to left page the same way, and no line is reordered by the growth.

### DSG-28001 A heading that outgrows its own block

- **Parent / sub-features:** child of DSG-28000, children DSG-28001.1 (the heading), DSG-28001.2 (the user), DSG-28001.3 (limits)
- **What it does:** Lets a heading wrap onto a second line when the phone's font grows, and never cuts a word in half.
- **Rules and edge cases:**
  - 1. A heading that outgrows its line wraps, on the rule in DSG-28000.
  - 2. The app never cuts a heading's own word in half, on the rule in DSG-28004.
  - 3. A user who sets a larger font sees the heading keep its own level of importance, on the rule in DSG-28001.
  - 4. The app never makes a heading the same size as body text to fit it, on the rule in DSG-28001.
  - 5. A user who reads a page with long headings sees every one wrap rather than shrink, on the rule in DSG-28000.
  - 6. The app never changes the page's own outline through a wrapped heading, on the rule in DSG-14500.
  - 7. A user who sets the font back sees the heading on one line again, on the rule in DSG-28001.
- **Data:** the page's own text and the phone's own setting.
- **API and events:** none.
- **UI:** the page; states: heading wrapped.
- **Repo placement:** `packages/core/src/design-tokens/index.ts` for the page's own text sizes.
- **Dependencies:** DSG-28000.
- **Acceptance:**
  - [ ] Heading wraps.
  - [ ] No word cut.
  - [ ] Level kept.
  - [ ] Outline kept.
  - [ ] One line again.
- **Test plan:** unit (heading path), manual script (read a page with long headings at the largest font).
- **Sources:** our design.
- **Baseline:** no rule covers a heading that outgrows its own block at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-28002 A table at the phone's larger font

- **Parent / sub-features:** child of DSG-28000, children DSG-28002.1 (the table), DSG-28002.2 (the user), DSG-28002.3 (limits)
- **What it does:** Keeps a table's own columns readable when the phone's font grows, and never hides a column to fit.
- **Rules and edge cases:**
  - 1. A table at a larger font keeps all its columns, on the rule in DSG-28000.
  - 2. The app never hides a column to make a table fit, on the rule in DSG-28004.
  - 3. A user who reads a wide table at the largest font scrolls it sideways, on the rule in DSG-28002.
  - 4. The app never shrinks a table's own text to keep it on one screen, on the rule in DSG-28002.
  - 5. A user who reads a table with two directions sees each cell in its own, on the rule in DSG-28000.
  - 6. The app never changes the table's own row order through the larger font, on the rule in DSG-10300.
  - 7. A user who sets the font back sees the table as it was, on the rule in DSG-28002.
- **Data:** the page's own text and the phone's own setting.
- **API and events:** none.
- **UI:** the page; states: table at a larger font.
- **Repo placement:** `packages/core/src/design-tokens/index.ts` for the page's own text sizes.
- **Dependencies:** DSG-28000.
- **Acceptance:**
  - [ ] All columns kept.
  - [ ] No column hidden.
  - [ ] Sideways scroll works.
  - [ ] Row order kept.
  - [ ] Back as before.
- **Test plan:** unit (table path), manual script (read a table at the largest font).
- **Sources:** our design.
- **Baseline:** no rule covers a table at the phone's larger font at commit 37105ab.
- **Arabic and RTL:** A table at a larger font keeps each cell's own direction, and a right to left table still starts from the right.

### DSG-28003 A page read with the phone's own bold text setting

- **Parent / sub-features:** child of DSG-28000, children DSG-28003.1 (the bold setting), DSG-28003.2 (the user), DSG-28003.3 (limits)
- **What it does:** Follows the phone's own bold text setting on a page, and never takes a block's own bold words as a signal of anything more.
- **Rules and edge cases:**
  - 1. A page's text follows the phone's own bold setting, on the rule in DSG-28000.
  - 2. The app never treats the phone's bold setting as a change to a block's own bold words, on the rule in DSG-28004.
  - 3. A user who sets bold text sees every block's words bold, on the rule in DSG-28003.
  - 4. The app never makes a heading unreadable through a bold setting, on the rule in DSG-28003.
  - 5. A user who reads a block with its own bold words sees them stand out from the rest, on the rule in DSG-28000.
  - 6. The app never changes the page's own tokens through the phone's setting, on the rule in `packages/core/src/design-tokens/index.ts`.
  - 7. A user who turns bold off sees the block's own bold words only, on the rule in DSG-28003.
- **Data:** the page's own text and the phone's own setting.
- **API and events:** none.
- **UI:** the page; states: bold text.
- **Repo placement:** `packages/core/src/design-tokens/index.ts` for the page's own text sizes.
- **Dependencies:** DSG-28000.
- **Acceptance:**
  - [ ] Bold setting followed.
  - [ ] Own bold words distinct.
  - [ ] Headings readable.
  - [ ] Tokens kept.
  - [ ] Own bold only after.
- **Test plan:** unit (bold path), manual script (turn on the phone's bold text and open a page).
- **Sources:** our design.
- **Baseline:** no rule covers a page read with the phone's own bold text setting at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-28004 What the phone's font setting never changes

- **Parent / sub-features:** child of DSG-28000, children DSG-28004.1 (the limits), DSG-28004.2 (the user), DSG-28004.3 (limits)
- **What it does:** Keeps the phone's own font settings a way the page is drawn, and never a change to the page's own text, its tokens, or what a guest sees.
- **Rules and edge cases:**
  - 1. A larger font never changes the page's own text or its tokens, on the rule in `packages/core/src/design-tokens/index.ts`.
  - 2. A larger font never changes the page's own layout or block order, on the rule in DSG-28000.
  - 3. A larger font never changes what a guest sees on their own phone, on the rule in DSG-28004.
  - 4. A larger font never changes the page's own history, on the rule in `packages/db/src/repos/canvas.ts`.
  - 5. A larger font never changes the page's own printed output, on the rule in DSG-4500.
  - 6. A larger font never changes another person's own view of the page, on the rule in DSG-28002.
  - 7. A larger font never changes the page's own cover or title, on the rule in DSG-28004.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any font setting.
- **Repo placement:** `packages/core/src/design-tokens/index.ts` for the page's own text sizes.
- **Dependencies:** DSG-28000.
- **Acceptance:**
  - [ ] Text kept.
  - [ ] Layout kept.
  - [ ] Guest view kept.
  - [ ] Print kept.
  - [ ] Cover kept.
- **Test plan:** unit (no stored change), manual script (set the largest font and compare the page and its print).
- **Sources:** our design.
- **Baseline:** no rule covers what the phone's font setting never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
