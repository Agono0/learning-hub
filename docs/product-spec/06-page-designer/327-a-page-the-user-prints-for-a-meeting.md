# 06.327 Page designer: a page the user prints for a meeting

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A page that keeps its own text readable is DSG-9300, a page the user opens on a phone held sideways is DSG-27000, and the page's own style lives in `packages/core/src/design-tokens/index.ts`.

### DSG-32700 A page the user prints for a meeting

- **Parent / sub-features:** child of DSG-9300, children DSG-32700.1 (the print), DSG-32700.2 (the reader), DSG-32700.3 (limits)
- **What it does:** Prints a page's own blocks on sheets the user can hand round, and never prints a reader's own view of them.
- **Rules and edge cases:**
  - 1. A user prints a page with its own blocks on sheets, on the rule in DSG-9300.
  - 2. The app never prints a reader's own ticks or notes, on the rule in DSG-32704.
  - 3. A user who prints sees a plain preview before the sheets go, on the rule in DSG-32700.
  - 4. The app never prints a block the user hid from readers, on the rule in DSG-32700.
  - 5. A reader who prints the same page sees the same sheets, on the rule in DSG-32702.
  - 6. The app never counts a print as a change to the page, on the rule in DSG-32704.
  - 7. A user who prints again after an edit sees the new text, on the rule in DSG-32701.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the page menu; states: print preview.
- **Repo placement:** `packages/core/src/design-tokens/index.ts` for the page's own style.
- **Dependencies:** DSG-9300.
- **Acceptance:**
  - [ ] Sheets from the page.
  - [ ] No reader data.
  - [ ] Preview shown.
  - [ ] Hidden blocks left out.
  - [ ] Second print current.
- **Test plan:** unit (print path), manual script (print a page with a picture and a table).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/design-tokens/index.ts` holds the page's own style at commit 37105ab and no rule covers printing a page.
- **Arabic and RTL:** The sheets keep each block's own direction.

### DSG-32701 A block that splits across two sheets

- **Parent / sub-features:** child of DSG-32700, children DSG-32701.1 (the split), DSG-32701.2 (the reader), DSG-32701.3 (limits)
- **What it does:** Keeps a block whole on one sheet where it fits, and says plainly when it had to split.
- **Rules and edge cases:**
  - 1. A block that fits on one sheet stays whole, on the rule in DSG-9300.
  - 2. The app never cuts a block's own words mid line, on the rule in DSG-32704.
  - 3. A user who prints a long block sees one plain line that it splits, on the rule in DSG-32701.
  - 4. The app never shrinks a block's own text to make it fit, on the rule in DSG-32701.
  - 5. A reader who reads the sheets sees the split at a word, on the rule in DSG-32700.
  - 6. The app never counts a split as a missing block, on the rule in DSG-32704.
  - 7. A user who prints a shorter block sees it whole again, on the rule in DSG-32701.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the print preview; states: split block.
- **Repo placement:** `packages/core/src/design-tokens/index.ts` for the page's own style.
- **Dependencies:** DSG-32700.
- **Acceptance:**
  - [ ] Whole where it fits.
  - [ ] Nothing cut mid line.
  - [ ] Line shown.
  - [ ] Text not shrunk.
  - [ ] Split at a word.
- **Test plan:** unit (split path), manual script (print a block longer than a sheet).
- **Sources:** our design.
- **Baseline:** no rule covers a block that splits across two sheets at commit 37105ab.
- **Arabic and RTL:** The split follows the block's own direction.

### DSG-32702 A page printed for a reader who is not at the meeting

- **Parent / sub-features:** child of DSG-32700, children DSG-32702.1 (the absent reader), DSG-32702.2 (the reader), DSG-32702.3 (limits)
- **What it does:** Prints the same sheets for a reader who was not there, and never prints a reader's own name on them.
- **Rules and edge cases:**
  - 1. A reader who was not at the meeting prints the same sheets, on the rule in DSG-9300.
  - 2. The app never prints a reader's own name or ticks on the sheets, on the rule in DSG-32704.
  - 3. A reader who prints sees the page as its user sees it, on the rule in DSG-32702.
  - 4. The app never prints a share link's own address on the sheets, on the rule in DSG-32702.
  - 5. A user who prints for a reader sees no difference from their own sheets, on the rule in DSG-32700.
  - 6. The app never counts a reader's print as the user's, on the rule in DSG-32704.
  - 7. A reader who prints after a change sees the new sheets, on the rule in DSG-32702.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the page; states: printed by a reader.
- **Repo placement:** `packages/core/src/design-tokens/index.ts` for the page's own style.
- **Dependencies:** DSG-32700.
- **Acceptance:**
  - [ ] Same sheets.
  - [ ] No names.
  - [ ] Page as seen.
  - [ ] No address printed.
  - [ ] New sheets after a change.
- **Test plan:** unit (reader path), manual script (print the page from a reader's own view).
- **Sources:** our design.
- **Baseline:** no rule covers a page printed by a reader who was not there at commit 37105ab.
- **Arabic and RTL:** Direction follows each block's own text.

### DSG-32703 A page printed in the dark

- **Parent / sub-features:** child of DSG-32700, children DSG-32703.1 (the dark theme), DSG-32703.2 (the reader), DSG-32703.3 (limits)
- **What it does:** Prints a page on white sheets even when the user reads it in the dark theme, and never prints a dark background.
- **Rules and edge cases:**
  - 1. A page read in the dark theme prints on white sheets, on the rule in DSG-9300.
  - 2. The app never prints a dark background behind the user's own words, on the rule in DSG-32704.
  - 3. A user who prints from the dark theme sees one plain line that the sheets are light, on the rule in DSG-32703.
  - 4. The app never changes the page's own theme for the user's screen, on the rule in DSG-32703.
  - 5. A reader who reads the sheets sees the page's own words as they are, on the rule in DSG-32700.
  - 6. The app never counts a light print as a change of theme, on the rule in DSG-32704.
  - 7. A user who prints from the light theme sees the same sheets, on the rule in DSG-32703.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the print preview; states: dark theme.
- **Repo placement:** `packages/core/src/design-tokens/index.ts` for the page's own style.
- **Dependencies:** DSG-32700.
- **Acceptance:**
  - [ ] White sheets.
  - [ ] No dark background.
  - [ ] Line shown.
  - [ ] Screen theme kept.
  - [ ] Same from light theme.
- **Test plan:** unit (theme path), manual script (print a page from the dark theme).
- **Sources:** our design.
- **Baseline:** no rule covers a page printed in the dark theme at commit 37105ab.
- **Arabic and RTL:** Direction follows the page's own text.

### DSG-32704 What a print never changes

- **Parent / sub-features:** child of DSG-32700, children DSG-32704.1 (the limits), DSG-32704.2 (the reader), DSG-32704.3 (limits)
- **What it does:** Keeps a print a copy of the page on paper, and never a change to the page, its readers or their own view.
- **Rules and edge cases:**
  - 1. A print never changes the page's own blocks, on the rule in DSG-32704.
  - 2. A print never changes who can read the page, on the rule in DSG-29900.
  - 3. A print never changes a reader's own ticks or notes, on the rule in DSG-32704.
  - 4. A print never changes what a search finds in the page, on the rule in DSG-27900.
  - 5. A print never changes the page's own theme, on the rule in DSG-32703.
  - 6. A print never changes another page the user has open, on the rule in DSG-32704.
  - 7. A print never changes what the app stores about a reader, on the rule in DSG-32704.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any print.
- **Repo placement:** `packages/core/src/design-tokens/index.ts` for the page's own style.
- **Dependencies:** DSG-32700.
- **Acceptance:**
  - [ ] Blocks kept.
  - [ ] Readers kept.
  - [ ] Reader data kept.
  - [ ] Search kept.
  - [ ] Theme kept.
- **Test plan:** unit (no stored change), manual script (print a page twice and compare it).
- **Sources:** our design.
- **Baseline:** no rule covers what a print never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
