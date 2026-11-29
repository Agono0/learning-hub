# 06.128 Page designer: a block longer than the screen

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A page's blocks are DSG-2000, its scroll is DSG-11701 and its print rule is DSG-6400. A long page is DSG-6500.

### DSG-12900 A block taller than one screen

- **Parent / sub-features:** child of DSG-2000, children DSG-12900.1 (the block), DSG-12900.2 (the page), DSG-12900.3 (limits)
- **What it does:** Lets a tall block scroll with the page instead of being cut to the screen.
- **Rules and edge cases:**
  - 1. A block taller than the screen keeps its whole height and the app never cuts it to one screen.
  - 2. The page scrolls through the block and the app never scrolls inside the block on its own.
  - 3. The app never splits a block into two to fit a screen.
  - 4. A tall block's own spacing stays as it was and the app never tightens it to fit.
  - 5. The app never hides the end of a tall block behind the app's own bar.
  - 6. A tall block keeps its own text size and the app never shrinks it.
  - 7. The app never shows a "more" action inside a tall block.
- **Data:** page blocks.
- **API and events:** none.
- **UI:** the page view.
- **Repo placement:** page view.
- **Dependencies:** DSG-2000.
- **Acceptance:**
  - [ ] Whole height kept.
  - [ ] Page scrolls.
  - [ ] Never split.
  - [ ] End not hidden.
  - [ ] No "more" action.
- **Test plan:** visual check of a block several screens tall on a phone.
- **Sources:** our design.
- **Baseline:** `[ ]` no tall block rule exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-12901 A tall block and the page's place

- **Parent / sub-features:** child of DSG-12900, children DSG-12901.1 (the scroll), DSG-12901.2 (returning), DSG-12901.3 (limits)
- **What it does:** Keeps a user's place inside a tall block when they scroll away and come back.
- **Rules and edge cases:**
  - 1. A user who scrolls away from a tall block and returns finds the same place.
  - 2. The app never jumps to the top of a tall block when the page is redrawn.
  - 3. A page opened again after a close opens at the place the user left, on the rule in DSG-12400.
  - 4. The app never keeps a second scroll figure for a block and the page's own figure.
  - 5. A tall block that grows while the user reads it keeps their place.
  - 6. The app never scrolls a tall block on its own to show a change.
  - 7. The app never shows a scroll bar inside a block.
- **Data:** page blocks.
- **API and events:** none.
- **UI:** the page view.
- **Repo placement:** page view.
- **Dependencies:** DSG-12900.
- **Acceptance:**
  - [ ] Place kept.
  - [ ] No jump to the top.
  - [ ] Place kept across a close.
  - [ ] One scroll figure.
  - [ ] No inner scroll bar.
- **Test plan:** unit (scroll place after a redraw), visual check.
- **Sources:** our design.
- **Baseline:** `[ ]` no tall block rule exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-12902 A tall block in print

- **Parent / sub-features:** child of DSG-12900, children DSG-12902.1 (the break), DSG-12902.2 (the repeat), DSG-12902.3 (limits)
- **What it does:** Keeps a tall block readable across printed pages without repeating its first line on each.
- **Rules and edge cases:**
  - 1. A tall block continues across printed pages and the app never cuts its text off at the first page.
  - 2. The app never repeats a block's first line at the top of each printed page.
  - 3. A block's own spacing is kept at a page break and the app never drops the gap.
  - 4. The app never prints a tall block smaller to fit one page.
  - 5. A block that cannot be split, such as a table row, moves whole to the next page.
  - 6. The app never prints a block's scroll place and never marks where a reader left off.
  - 7. A page with a tall block still prints every block after it, on the rule in DSG-6400.
- **Data:** page blocks.
- **API and events:** none.
- **UI:** print.
- **Repo placement:** print.
- **Dependencies:** DSG-12900.
- **Acceptance:**
  - [ ] Continues across pages.
  - [ ] No repeated first line.
  - [ ] Spacing kept at the break.
  - [ ] Not shrunk to fit.
  - [ ] Later blocks printed.
- **Test plan:** print preview check with a block three pages long.
- **Sources:** our design.
- **Baseline:** `[ ]` no print module exists in the repo at commit 37105ab, so no print rule is in code.
- **Arabic and RTL:** Print direction follows the page.

### DSG-12903 A tall block on a slow device

- **Parent / sub-features:** child of DSG-12900, children DSG-12903.1 (the drawing), DSG-12903.2 (the words), DSG-12903.3 (limits)
- **What it does:** Keeps a tall block from making the page stutter while a user scrolls it.
- **Rules and edge cases:**
  - 1. A tall block draws only the part on screen and the app never draws all of it at once.
  - 2. The app never shows a blank band where a part of the block has not drawn yet.
  - 3. Scrolling a tall block keeps the text in place and the app never lets it jump.
  - 4. The app never shows a loading line inside a tall block.
  - 5. The app never lowers a block's text quality to keep up.
  - 6. The app never counts how long a block takes to draw.
  - 7. A page with a tall block scrolls the same on a slow device and the app never changes what it shows.
- **Data:** page blocks.
- **API and events:** none.
- **UI:** the page view.
- **Repo placement:** page view.
- **Dependencies:** DSG-12900.
- **Acceptance:**
  - [ ] Only the visible part drawn.
  - [ ] No blank band.
  - [ ] Text steady while scrolling.
  - [ ] No loading line.
  - [ ] Same content on a slow device.
- **Test plan:** device check under a slow processor setting.
- **Sources:** our design.
- **Baseline:** `[ ]` no drawing rule exists for a tall block at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-12904 What a tall block never becomes

- **Parent / sub-features:** child of DSG-12900, children DSG-12904.1 (no collapse), DSG-12904.2 (no counts), DSG-12904.3 (limits)
- **What it does:** Keeps a tall block from being folded away or summarised by the app.
- **Rules and edge cases:**
  - 1. The app never collapses a tall block and never offers to fold one.
  - 2. The app never shows a summary of a tall block in place of it.
  - 3. The app never counts a block's lines and never shows a reading time.
  - 4. The app never marks a tall block as long in the page's outline.
  - 5. The app never splits a tall block into pages of its own.
  - 6. The app never sends a tall block to a reader in part.
  - 7. The help states in one sentence that a block keeps its whole content however long it is.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-12900.
- **Acceptance:**
  - [ ] Never collapsed.
  - [ ] No summary.
  - [ ] No counts.
  - [ ] No mark in the outline.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check the outline of a page with a tall block.
- **Sources:** our design.
- **Baseline:** `[ ]` no collapse path exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
