# 06.337 Page designer: a page the user reads with no network

**Status:** reachable - `packages/core/src/a11y.ts` exists and the import graph reaches it; `packages/core/tests/a11y-wcag.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A page the user opens on a phone held sideways is DSG-27000, a page that keeps its own text readable is DSG-9300, and block data lives in `packages/db/src/repos/canvas.ts`.

### DSG-33700 A page the user reads with no network

- **Parent / sub-features:** child of DSG-27000, children DSG-33700.1 (the offline read), DSG-33700.2 (the reader), DSG-33700.3 (limits)
- **What it does:** Opens a page the user already read while the device has no network, and never shows words it did not already have.
- **Rules and edge cases:**
  - 1. A page the user already read opens with no network, on the rule in DSG-27000.
  - 2. The app never shows words it did not already have, on the rule in DSG-33704.
  - 3. A user who opens it sees one plain line that it may be out of date, on the rule in DSG-33700.
  - 4. The app never pretends an offline page is current, on the rule in DSG-33700.
  - 5. A reader who opens it sees the page as it was, on the rule in DSG-33702.
  - 6. The app never counts an offline read as a fresh visit, on the rule in DSG-33704.
  - 7. A user who reconnects sees the page as it is now, on the rule in DSG-33701.
- **Data:** the page's own blocks as last read.
- **API and events:** none.
- **UI:** the page; states: offline.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own blocks.
- **Dependencies:** DSG-27000.
- **Acceptance:**
  - [ ] Opens offline.
  - [ ] Nothing invented.
  - [ ] Line shown.
  - [ ] Reader sees the old page.
  - [ ] Current on reconnect.
- **Test plan:** unit (offline path), manual script (read a page, turn the network off, open it again).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the page's own blocks at commit 37105ab and no rule covers reading a page with no network.
- **Arabic and RTL:** The page keeps each block's own direction.

### DSG-33701 A page that changed while the user was offline

- **Parent / sub-features:** child of DSG-33700, children DSG-33701.1 (the change), DSG-33701.2 (the reader), DSG-33701.3 (limits)
- **What it does:** Says plainly which blocks changed while the user was offline, and never replaces what they were reading without a word.
- **Rules and edge cases:**
  - 1. A user who reconnects sees which blocks changed, on the rule in DSG-27000.
  - 2. The app never replaces a block under a reader without a word, on the rule in DSG-33704.
  - 3. A user who reconnects sees one plain line naming the changed blocks, on the rule in DSG-33701.
  - 4. The app never changes the page's own order for a change, on the rule in DSG-33701.
  - 5. A reader who reloads sees the page as it is now, on the rule in DSG-33700.
  - 6. The app never counts a change as a new page, on the rule in DSG-33704.
  - 7. A user who ignores the line keeps reading what they have until they reload, on the rule in DSG-33701.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the page; states: changed while offline.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own blocks.
- **Dependencies:** DSG-33700.
- **Acceptance:**
  - [ ] Changed blocks named.
  - [ ] Nothing swapped silently.
  - [ ] Line shown.
  - [ ] Order kept.
  - [ ] Reload current.
- **Test plan:** unit (change path), manual script (change a page while a reader is offline).
- **Sources:** our design.
- **Baseline:** no rule covers a page that changed while the user was offline at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### DSG-33702 A picture that was never loaded

- **Parent / sub-features:** child of DSG-33700, children DSG-33702.1 (the picture), DSG-33702.2 (the reader), DSG-33702.3 (limits)
- **What it does:** Shows a plain frame where a picture never loaded, and never shows a picture the page did not have.
- **Rules and edge cases:**
  - 1. A picture that never loaded shows a plain frame, on the rule in DSG-27000.
  - 2. The app never shows a picture the page did not have, on the rule in DSG-33704.
  - 3. A reader who sees the frame can read the words around it, on the rule in DSG-33702.
  - 4. The app never swaps in another picture, on the rule in DSG-33702.
  - 5. A user who reconnects sees the picture load, on the rule in DSG-33700.
  - 6. The app never counts a missing picture as a broken block, on the rule in DSG-33704.
  - 7. A reader who taps the frame sees one plain line about the network, on the rule in DSG-33702.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the page; states: picture missing.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own blocks.
- **Dependencies:** DSG-33700.
- **Acceptance:**
  - [ ] Plain frame.
  - [ ] Nothing swapped in.
  - [ ] Words readable.
  - [ ] Loads on reconnect.
  - [ ] Line on a tap.
- **Test plan:** unit (picture path), manual script (open an unread page with no network).
- **Sources:** our design.
- **Baseline:** no rule covers a picture that was never loaded at commit 37105ab.
- **Arabic and RTL:** The frame reads in the page's own direction.

### DSG-33703 A page the user never opened before

- **Parent / sub-features:** child of DSG-33700, children DSG-33703.1 (the first open), DSG-33703.2 (the reader), DSG-33703.3 (limits)
- **What it does:** Says plainly that a page never opened before needs a network, and never shows a page half loaded.
- **Rules and edge cases:**
  - 1. A page never opened before says it needs a network, on the rule in DSG-27000.
  - 2. The app never shows a page half loaded, on the rule in DSG-33704.
  - 3. A user who tries sees one plain line and can try again, on the rule in DSG-33703.
  - 4. The app never keeps part of a page it never opened, on the rule in DSG-33703.
  - 5. A user who reconnects sees the page open, on the rule in DSG-33700.
  - 6. The app never counts a refused open as a broken page, on the rule in DSG-33704.
  - 7. A user who opens it once sees it open offline later, on the rule in DSG-33703.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the page; states: never opened.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own blocks.
- **Dependencies:** DSG-33700.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Nothing half loaded.
  - [ ] Try again works.
  - [ ] Nothing partial kept.
  - [ ] Offline later works.
- **Test plan:** unit (first open path), manual script (open a new page with no network).
- **Sources:** our design.
- **Baseline:** no rule covers a page the user never opened before at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### DSG-33704 What an offline read never changes

- **Parent / sub-features:** child of DSG-33700, children DSG-33704.1 (the limits), DSG-33704.2 (the reader), DSG-33704.3 (limits)
- **What it does:** Keeps an offline read a look at a copy, and never a change to the page, its readers or a reader's own record.
- **Rules and edge cases:**
  - 1. An offline read never changes the page's own blocks, on the rule in DSG-33704.
  - 2. An offline read never changes who can read the page, on the rule in DSG-33704.
  - 3. An offline read never changes a reader's own ticks or notes, on the rule in DSG-33704.
  - 4. An offline read never changes what a search finds in the page, on the rule in DSG-27900.
  - 5. An offline read never changes the page's own text size, on the rule in `packages/core/src/a11y.ts`.
  - 6. An offline read never changes another page the user owns, on the rule in DSG-33704.
  - 7. An offline read never changes what the app stores about a reader, on the rule in DSG-33704.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any offline read.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own blocks.
- **Dependencies:** DSG-33700.
- **Acceptance:**
  - [ ] Blocks kept.
  - [ ] Readers kept.
  - [ ] Ticks kept.
  - [ ] Search kept.
  - [ ] Text size kept.
- **Test plan:** unit (no stored change), manual script (read a page offline and compare it on reconnect).
- **Sources:** our design.
- **Baseline:** no rule covers what an offline read never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
