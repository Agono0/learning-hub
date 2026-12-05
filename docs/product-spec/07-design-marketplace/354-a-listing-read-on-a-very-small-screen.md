# 07.354 Design marketplace: a listing read on a very small screen

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. An item with a very long name is MKT-8800, looking at an item's screenshots is MKT-8400, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-35400 A listing read on a very small screen

- **Parent / sub-features:** child of MKT-8800, children MKT-35400.1 (the small screen), MKT-35400.2 (the reader), MKT-35400.3 (limits)
- **What it does:** Keeps a listing's own words and price readable on a small screen, and never hides the price below the fold.
- **Rules and edge cases:**
  - 1. A listing keeps its price in view on a small screen, on the rule in MKT-8800.
  - 2. The app never hides the price below the fold, on the rule in MKT-35404.
  - 3. A reader who looks sees the item's own name in full, on the rule in MKT-35400.
  - 4. The app never changes the listing's own words for the screen, on the rule in MKT-35400.
  - 5. A reader who scrolls sees the screenshots at the width they have, on the rule in MKT-35402.
  - 6. The app never counts the small screen as a cut down listing, on the rule in MKT-35404.
  - 7. A reader who turns the phone sideways sees the same listing wider, on the rule in MKT-35401.
- **Data:** the listing's own words.
- **API and events:** none.
- **UI:** the listing; states: small screen.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-8800.
- **Acceptance:**
  - [ ] Price in view.
  - [ ] Nothing below the fold.
  - [ ] Name in full.
  - [ ] Words kept.
  - [ ] Sideways works.
- **Test plan:** unit (small screen path), manual script (open a listing on a small phone).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers a listing read on a very small screen.
- **Arabic and RTL:** The words and the price sit at the reader's own starting edge.

### MKT-35401 A screenshot too small to read on a small screen

- **Parent / sub-features:** child of MKT-35400, children MKT-35401.1 (the picture), MKT-35401.2 (the reader), MKT-35401.3 (limits)
- **What it does:** Lets a reader open a screenshot at its own size, and never leaves its words too small to read.
- **Rules and edge cases:**
  - 1. A reader opens a screenshot at its own size, on the rule in MKT-8400.
  - 2. The app never leaves a screenshot's words too small to read, on the rule in MKT-35404.
  - 3. A reader who opens one sees it whole, on the rule in MKT-35401.
  - 4. The app never changes the screenshot's own file for the screen, on the rule in MKT-35401.
  - 5. A reader who closes it sees the listing where they were, on the rule in MKT-35400.
  - 6. The app never counts an opened screenshot as a new one, on the rule in MKT-35404.
  - 7. A publisher who looks sees the screenshots that needed opening, on the rule in MKT-35401.
- **Data:** the listing's own screenshots.
- **API and events:** none.
- **UI:** the listing; states: screenshot opened.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-35400.
- **Acceptance:**
  - [ ] Opens at its size.
  - [ ] Words readable.
  - [ ] Whole picture shown.
  - [ ] File kept.
  - [ ] Back in place.
- **Test plan:** unit (screenshot path), manual script (open a screenshot on a small phone).
- **Sources:** our design.
- **Baseline:** no rule covers a screenshot too small to read at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-35402 A listing whose own buttons crowd a small screen

- **Parent / sub-features:** child of MKT-35400, children MKT-35402.1 (the buttons), MKT-35402.2 (the reader), MKT-35402.3 (limits)
- **What it does:** Keeps a listing's own buttons far enough apart to press, and never puts two of them on top of each other.
- **Rules and edge cases:**
  - 1. A listing's buttons stay far enough apart to press, on the rule in MKT-8800.
  - 2. The app never puts two buttons on top of each other, on the rule in MKT-35404.
  - 3. A reader who looks sees the buy button on its own line, on the rule in MKT-35402.
  - 4. The app never changes the listing's own words to make room, on the rule in MKT-35402.
  - 5. A reader who presses one sees the one they meant, on the rule in MKT-35400.
  - 6. The app never counts a crowded screen as a broken listing, on the rule in MKT-35404.
  - 7. A reader who turns the phone sideways sees them on one line, on the rule in MKT-35402.
- **Data:** the listing's own words.
- **API and events:** none.
- **UI:** the listing; states: buttons on a small screen.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-35400.
- **Acceptance:**
  - [ ] Buttons apart.
  - [ ] Nothing overlapping.
  - [ ] Buy button on its own line.
  - [ ] Words kept.
  - [ ] Sideways fits.
- **Test plan:** unit (button path), manual script (press buttons on a small phone).
- **Sources:** our design.
- **Baseline:** no rule covers crowded buttons on a small screen at commit 37105ab.
- **Arabic and RTL:** The buttons follow the reader's own reading direction.

### MKT-35403 A listing a reader zooms in to read

- **Parent / sub-features:** child of MKT-35400, children MKT-35403.1 (the zoom), MKT-35403.2 (the reader), MKT-35403.3 (limits)
- **What it does:** Lets a reader make a listing's words bigger, and never breaks the page's own layout when they do.
- **Rules and edge cases:**
  - 1. A reader makes the words bigger, on the rule in MKT-8800.
  - 2. The app never breaks the listing's own layout for bigger words, on the rule in MKT-35404.
  - 3. A reader who zooms sees the price still in view, on the rule in MKT-35403.
  - 4. The app never changes the listing's own words for the zoom, on the rule in MKT-35403.
  - 5. A reader who scrolls at that size sees every line in full, on the rule in MKT-35400.
  - 6. The app never counts the zoom as a different listing, on the rule in MKT-35404.
  - 7. A reader who goes back sees the size they had, on the rule in MKT-35403.
- **Data:** the listing's own words.
- **API and events:** none.
- **UI:** the listing; states: zoomed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-35400.
- **Acceptance:**
  - [ ] Bigger words work.
  - [ ] Layout holds.
  - [ ] Price still in view.
  - [ ] Words kept.
  - [ ] Size kept.
- **Test plan:** unit (zoom path), manual script (zoom a listing and scroll).
- **Sources:** our design.
- **Baseline:** no rule covers zooming into a listing at commit 37105ab.
- **Arabic and RTL:** The bigger words follow the reader's own direction.

### MKT-35404 What a small screen never changes

- **Parent / sub-features:** child of MKT-35400, children MKT-35404.1 (the limits), MKT-35404.2 (the reader), MKT-35404.3 (limits)
- **What it does:** Keeps a small screen a change to how a listing is drawn, and never a change to its words, its price or its files.
- **Rules and edge cases:**
  - 1. A small screen never changes the listing's own words, on the rule in MKT-35404.
  - 2. A small screen never changes the listing's own price, on the rule in MKT-25600.
  - 3. A small screen never changes the listing's own screenshots, on the rule in MKT-35404.
  - 4. A small screen never changes the item's own files, on the rule in MKT-35404.
  - 5. A small screen never changes what a search finds about the item, on the rule in MKT-28900.
  - 6. A small screen never changes another reader's own view, on the rule in MKT-35404.
  - 7. A small screen never changes the publisher's own listing page, on the rule in MKT-35404.
- **Data:** none.
- **API and events:** none.
- **UI:** the listing; states: any screen.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-35400.
- **Acceptance:**
  - [ ] Words kept.
  - [ ] Price kept.
  - [ ] Screenshots kept.
  - [ ] Files kept.
  - [ ] Other readers kept.
- **Test plan:** unit (no stored change), manual script (open a listing on two screen sizes and compare).
- **Sources:** our design.
- **Baseline:** no rule covers what a small screen never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
