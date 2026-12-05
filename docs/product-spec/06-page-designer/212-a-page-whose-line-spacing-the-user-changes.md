# 06.212 Page designer: a page whose line spacing the user changes

**Status:** reachable - `packages/core/src/design-tokens/index.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The page's type scale lives in `apps/web/app/globals.css`, a block's own settings in `packages/db/src/repos/canvas.ts`, and a reader's text size is DSG-21000.

### DSG-21200 A page whose line spacing the user changes

- **Parent / sub-features:** child of DSG-21000, children DSG-21200.1 (the change), DSG-21200.2 (the reader), DSG-21200.3 (limits)
- **What it does:** Lets a reader open up the lines of a page, and keeps a block's paragraphs apart instead of running them together.
- **Rules and edge cases:**
  - 1. A spacing the reader picks applies to every block's own text and the app never spaces one block and leaves the next tight.
  - 2. The app never changes the space between two blocks when the space between lines changes.
  - 3. The app never writes the reader's spacing into the page.
  - 4. The app never lets a block's own first line sit on top of the block above it.
  - 5. The reader's spacing stays while they read and the app never resets it when they scroll.
  - 6. The app never shows the spacing to the page's other readers.
  - 7. The app never applies the reader's spacing to the app's own controls.
- **Data:** the reader's own spacing for this page.
- **API and events:** none.
- **UI:** the page; states: default spacing, chosen spacing.
- **Repo placement:** `apps/web/app/globals.css` for the page's spacing; `packages/core/src/design-tokens/index.ts` for the shipped values.
- **Dependencies:** DSG-21000.
- **Acceptance:**
  - [ ] All blocks spaced.
  - [ ] Space between blocks kept.
  - [ ] Nothing stored.
  - [ ] No overlap.
  - [ ] Other readers unaffected.
- **Test plan:** unit (spacing applied), manual script (open up a long page and scroll it).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/app/globals.css` holds the page's spacing at commit 37105ab and no rule covers a reader's own line spacing.
- **Arabic and RTL:** Spacing is the same in either direction and never changes a block's alignment.

### DSG-21201 A block with its own spacing

- **Parent / sub-features:** child of DSG-21200, children DSG-21201.1 (the block), DSG-21201.2 (the reader), DSG-21201.3 (limits)
- **What it does:** Keeps a block's own spacing where the page's author set it, and never lets the reader's choice collapse two lists into one.
- **Rules and edge cases:**
  - 1. A block the author spaced tightly keeps its own look relative to the rest of the page and the app never makes it the same as its neighbour.
  - 2. The app never lets a list's items run into the next block when the reader's spacing is small.
  - 3. The app never lets a block's own spacing fall below the smallest the app shows, on the rule in DSG-21200.
  - 4. A block whose spacing the author set stays readable at the reader's smallest setting.
  - 5. The app never shows a block's own spacing in the page's settings.
  - 6. The app never changes the space above a heading when the reader's spacing changes.
  - 7. A block the reader pastes into the page takes the spacing of the block it lands in.
- **Data:** the block's own spacing.
- **API and events:** none.
- **UI:** the page; states: default, reader spacing.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's settings; `apps/web/app/globals.css` for the page's spacing.
- **Dependencies:** DSG-21200.
- **Acceptance:**
  - [ ] Block look kept.
  - [ ] Lists kept apart.
  - [ ] Smallest respected.
  - [ ] Heading space kept.
  - [ ] Pasted text follows the block.
- **Test plan:** unit (block spacing under a reader change), manual script (read a page with a tight list at the smallest spacing).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds a block's own settings at commit 37105ab and no rule covers the two spacings together.
- **Arabic and RTL:** Direction independent.

### DSG-21202 A spacing that makes a long block taller than the screen

- **Parent / sub-features:** child of DSG-21200, children DSG-21202.1 (the block), DSG-21202.2 (the reader), DSG-21202.3 (limits)
- **What it does:** Keeps a long block readable when a wide spacing makes it taller than the screen, and never splits it across two screens awkwardly.
- **Rules and edge cases:**
  - 1. A block taller than the screen keeps its lines together and the app never cuts a line across two screens.
  - 2. The reader's place in the block is kept when they scroll away and come back.
  - 3. The app never shortens a block's text to fit the screen.
  - 4. The app never shows the reader a block they cannot scroll through.
  - 5. A block the reader marks with a note keeps the note beside the line it belongs to, on the rule in DSG-4400.
  - 6. The app never puts a block's last line under the app's own bar at the bottom of the screen.
  - 7. The app never counts the block as longer than it is because of the reader's spacing, on the rule in DSG-16100.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: wide spacing, scrolled.
- **Repo placement:** `apps/web/app/globals.css` for the spacing; `packages/db/src/repos/canvas.ts` for the blocks.
- **Dependencies:** DSG-21200.
- **Acceptance:**
  - [ ] Lines not cut.
  - [ ] Place kept.
  - [ ] Text not shortened.
  - [ ] Scroll works.
  - [ ] Count unchanged.
- **Test plan:** unit (tall block), manual script (read a long block at the widest spacing on a phone).
- **Sources:** our design.
- **Baseline:** no rule covers a block taller than the screen at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-21203 Spacing and a block of code

- **Parent / sub-features:** child of DSG-21200, children DSG-21203.1 (the code), DSG-21203.2 (the reader), DSG-21203.3 (limits)
- **What it does:** Keeps a code block's lines aligned when a reader opens up the page, and never breaks the columns the code depends on.
- **Rules and edge cases:**
  - 1. A code block's own spacing changes with the reader's choice and its columns stay aligned, on the rule in DSG-14400.
  - 2. The app never wraps a code block's long line to fit the screen and never joins two lines.
  - 3. A reader who copies a code block gets the lines as written and the app never adds the spacing.
  - 4. The app never changes the code block's own size with the page's spacing.
  - 5. A code block the reader prints keeps its own spacing, on the rule in DSG-14402.
  - 6. The app never shows a code block's line numbers out of step with its lines.
  - 7. The app never applies the reader's spacing to the code block's own background.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: default, wide spacing.
- **Repo placement:** `apps/web/app/globals.css` for the code block's own type; `packages/db/src/repos/canvas.ts` for the block.
- **Dependencies:** DSG-21200.
- **Acceptance:**
  - [ ] Columns aligned.
  - [ ] No wrap.
  - [ ] Copy unchanged.
  - [ ] Numbers in step.
  - [ ] Print kept.
- **Test plan:** unit (code block under spacing), manual script (open up a page with an indented code block).
- **Sources:** our design.
- **Baseline:** no rule covers a code block under a reader's spacing at commit 37105ab.
- **Arabic and RTL:** A code block keeps its own left to right direction inside a right to left page.

### DSG-21204 What spacing never changes

- **Parent / sub-features:** child of DSG-21200, children DSG-21204.1 (the page), DSG-21204.2 (the reader), DSG-21204.3 (limits)
- **What it does:** Keeps spacing a reader's own reading aid, and never lets it touch the page's own content or another reader.
- **Rules and edge cases:**
  - 1. Spacing never changes a page's stored text, its block order, or its own settings.
  - 2. Spacing never reaches another reader of the same page, on the rule in DSG-21200.
  - 3. Spacing never changes what a copy or a printout holds, on the rule in DSG-21103.
  - 4. Spacing never appears in the page's history as a change.
  - 5. Spacing never changes a block's own spacing as the author set it, on the rule in DSG-21201.
  - 6. Spacing never changes the page's own count of words, on the rule in DSG-16104.
  - 7. Spacing never survives into a page the reader opens next.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any spacing.
- **Repo placement:** `apps/web/app/globals.css` for the page's spacing; `packages/db/src/repos/canvas.ts` for the stored blocks.
- **Dependencies:** DSG-21200.
- **Acceptance:**
  - [ ] Content untouched.
  - [ ] Others unaffected.
  - [ ] Copy and print unchanged.
  - [ ] History clean.
  - [ ] Next page default.
- **Test plan:** unit (stored content after a spacing change), manual script (change spacing and check the page's history).
- **Sources:** our design.
- **Baseline:** no rule covers what a reader's spacing never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
