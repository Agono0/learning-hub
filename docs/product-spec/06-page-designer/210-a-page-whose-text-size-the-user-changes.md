# 06.210 Page designer: a page whose text size the user changes

**Status:** reachable - `packages/core/src/design-tokens/index.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A page's own font is DSG-19502, the app's own sizes live in `packages/core/src/design-tokens/index.ts`, and a reader's own text size is DSG-16202.

### DSG-21000 A page whose text size the user changes

- **Parent / sub-features:** child of DSG-16202, children DSG-21000.1 (the change), DSG-21000.2 (the reader), DSG-21000.3 (limits)
- **What it does:** Lets a user read a page at a size they choose, and keeps every block in proportion instead of changing one kind of text.
- **Rules and edge cases:**
  - 1. A text size the user picks applies to the whole page and the app never enlarges one block and leaves its neighbour small.
  - 2. The app never changes the page's stored text and never writes the size into the page.
  - 3. The app never shows a block in a size that breaks its own line wrapping.
  - 4. The app never takes a size the user set for one page and applies it to another page, on the rule in DSG-21003.
  - 5. A size the user picks stays through a reload and the app never resets it when the page opens again.
  - 6. The app never enlarges the app's own controls with the page's text.
  - 7. The app never shows the size as a change the page's other readers see.
- **Data:** the reader's own size for this page.
- **API and events:** none.
- **UI:** the page; states: default size, chosen size.
- **Repo placement:** `apps/web/app/globals.css` for the page's own type scale; `packages/core/src/design-tokens/index.ts` for the sizes the app ships.
- **Dependencies:** DSG-16202.
- **Acceptance:**
  - [ ] Whole page scales.
  - [ ] Text not stored.
  - [ ] Wrapping kept.
  - [ ] Size survives a reload.
  - [ ] Other readers unaffected.
- **Test plan:** unit (size applied to every block), manual script (pick a larger size and reload the page).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/app/globals.css` holds the page's type scale at commit 37105ab and no rule covers a reader's own text size for a page.
- **Arabic and RTL:** The size applies in either direction and never changes a block's alignment.

### DSG-21001 A block whose own size the user set

- **Parent / sub-features:** child of DSG-21000, children DSG-21001.1 (the block), DSG-21001.2 (the reader), DSG-21001.3 (limits)
- **What it does:** Keeps a block's own size as the page's author set it when a reader changes the page's size, and never lets the two fight.
- **Rules and edge cases:**
  - 1. A block whose size the page's author set keeps its own relation to the rest of the page and the app never holds it at one size while the page grows around it.
  - 2. The app never treats a heading's larger size as a block that ignores the reader's choice.
  - 3. The app never lets a block's own size fall below the smallest size the app shows, on the rule in DSG-16202.
  - 4. The app never lets a block's own size grow past the page's width.
  - 5. A block the author set smaller than body text stays smaller after the change.
  - 6. The app never shows a block's own size in the page's settings.
  - 7. A block whose text the user pastes keeps the size of the block it lands in.
- **Data:** the block's own size, as the page's author set it.
- **API and events:** none.
- **UI:** the page; states: default, enlarged.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own settings; `apps/web/app/globals.css` for the scale.
- **Dependencies:** DSG-21000.
- **Acceptance:**
  - [ ] Relation kept.
  - [ ] Headings scale.
  - [ ] Smallest size respected.
  - [ ] Width respected.
  - [ ] Pasted text follows the block.
- **Test plan:** unit (block size under a page change), manual script (enlarge a page that holds a heading and a small note).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds a block's own settings at commit 37105ab and no rule covers the two sizes together.
- **Arabic and RTL:** Direction independent.

### DSG-21002 A guest who reads a page at a larger size

- **Parent / sub-features:** child of DSG-21000, children DSG-21002.1 (the guest), DSG-21002.2 (the page), DSG-21002.3 (limits)
- **What it does:** Lets a guest read a shared page at their own size and never sends that choice back to the page's owner.
- **Rules and edge cases:**
  - 1. A guest can enlarge a shared page and the app never shows the choice to the owner.
  - 2. The app never writes the guest's size into the page's own settings.
  - 3. The app never shows a guest a page that cannot be enlarged because the owner set a size.
  - 4. The app never keeps a guest's size after they close the page and come back, on the rule in DSG-5700.
  - 5. A guest's size stays while they move between blocks on the same page.
  - 6. The app never shows the guest a different page because their size made it taller.
  - 7. The app never counts a size change as a reading of the page, on the rule in DSG-20304.
- **Data:** none kept.
- **API and events:** none.
- **UI:** the guest view; states: default, enlarged.
- **Repo placement:** `apps/web/app/globals.css` for the scale; the guest view in `apps/web/src/components`.
- **Dependencies:** DSG-21000.
- **Acceptance:**
  - [ ] Guest can enlarge.
  - [ ] Owner does not see it.
  - [ ] Nothing written.
  - [ ] Nothing kept.
  - [ ] Not counted.
- **Test plan:** unit (guest size), manual script (enlarge a guest page and reopen the link).
- **Sources:** our design.
- **Baseline:** no rule covers a guest's own text size at commit 37105ab.
- **Arabic and RTL:** The guest's own direction is used for the page.

### DSG-21003 A size that a picture and a table cannot follow

- **Parent / sub-features:** child of DSG-21000, children DSG-21003.1 (the blocks), DSG-21003.2 (the reader), DSG-21003.3 (limits)
- **What it does:** Keeps a picture and a table readable when the page's text grows, and never stretches either one past the page.
- **Rules and edge cases:**
  - 1. A picture keeps its own size when the page's text grows and the app never stretches it to match the lines beside it.
  - 2. A table grows its rows with the text and the app never cuts a cell's words to keep the table narrow, on the rule in DSG-10402.
  - 3. A table too wide for the page scrolls sideways and the app never shrinks its text to fit.
  - 4. A picture with a caption keeps the caption under it at the page's new size.
  - 5. The app never makes a block's own image disappear because the text around it grew.
  - 6. A block the page prints keeps the reader's size out of the printout, on the rule in DSG-17704.
  - 7. The app never shows the reader a warning about a picture that did not grow.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: default, enlarged.
- **Repo placement:** `apps/web/app/globals.css` for the scale; `packages/db/src/repos/canvas.ts` for the blocks.
- **Dependencies:** DSG-21000.
- **Acceptance:**
  - [ ] Picture not stretched.
  - [ ] Table rows grow.
  - [ ] Wide table scrolls.
  - [ ] Caption follows.
  - [ ] Print unaffected.
- **Test plan:** unit (mixed blocks under a size change), manual script (enlarge a page holding a picture and a wide table).
- **Sources:** our design.
- **Baseline:** no rule covers pictures and tables under a reader's size at commit 37105ab.
- **Arabic and RTL:** A table's own column order follows the page's direction.

### DSG-21004 Undoing a text size change

- **Parent / sub-features:** child of DSG-21000, children DSG-21004.1 (the undo), DSG-21004.2 (the reader), DSG-21004.3 (limits)
- **What it does:** Puts a page back to the size the app ships in one step, and never leaves a block at a size the reader did not choose.
- **Rules and edge cases:**
  - 1. One control puts the page back to the size the app ships and the app never asks the reader to step back one size at a time.
  - 2. The app never counts the size change in the page's own undo, on the rule in DSG-11204.
  - 3. A reader who undoes a size change keeps their place on the page.
  - 4. The app never keeps the enlarged size for a page the reader opens next.
  - 5. The app never writes the reader's size into a copy of the page.
  - 6. The app never shows the page's other readers that a size was undone.
  - 7. A size the reader set and then undid leaves no record the app shows them later.
- **Data:** the reader's own size for this page.
- **API and events:** none.
- **UI:** the page; states: enlarged, back to default.
- **Repo placement:** `apps/web/app/globals.css` for the scale; `packages/core/src/design-tokens/index.ts` for the shipped sizes.
- **Dependencies:** DSG-21000.
- **Acceptance:**
  - [ ] One step back.
  - [ ] Page undo untouched.
  - [ ] Place kept.
  - [ ] Next page default.
  - [ ] No record shown.
- **Test plan:** unit (reset to shipped size), manual script (enlarge then reset and check the next page).
- **Sources:** our design.
- **Baseline:** no rule covers undoing a reader's size at commit 37105ab; shipped sizes are in `packages/core/src/design-tokens/index.ts`.
- **Arabic and RTL:** Direction independent.
