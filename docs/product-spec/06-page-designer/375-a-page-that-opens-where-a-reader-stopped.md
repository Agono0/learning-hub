# 06.375 Page designer: a page that opens where a reader stopped

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A block a reader folds away under a heading is DSG-36500, a page shared for a few days is DSG-31300, and page blocks live in `packages/db/src/repos/canvas.ts`.

### DSG-37500 A page that opens where a reader stopped

- **Parent / sub-features:** child of DSG-36500, children DSG-37500.1 (the place), DSG-37500.2 (the reader), DSG-37500.3 (limits)
- **What it does:** Opens a long page where a reader stopped last time, and never moves them without saying so.
- **Rules and edge cases:**
  - 1. A long page opens where the reader stopped, on the rule in DSG-36500.
  - 2. The app never moves a reader without telling them, on the rule in DSG-37504.
  - 3. A reader who comes back sees the block named in plain words, on the rule in DSG-37500.
  - 4. The app never changes the page's own words for the place, on the rule in DSG-37500.
  - 5. A reader who reads on sees the next block below, on the rule in DSG-37502.
  - 6. The app never counts the place as a new page, on the rule in DSG-37504.
  - 7. A reader who wants the top sees a plain way back, on the rule in DSG-37501.
- **Data:** the reader's own place in the page.
- **API and events:** none.
- **UI:** the page; states: resumed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-36500.
- **Acceptance:**
  - [ ] Opens at the place.
  - [ ] Nothing moved silently.
  - [ ] Block named.
  - [ ] Words kept.
  - [ ] Top offered.
- **Test plan:** unit (resume path), manual script (close a long page halfway and reopen it).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` stores page blocks at commit 37105ab and no rule covers opening a page where a reader stopped.
- **Arabic and RTL:** Direction independent.

### DSG-37501 A place a reader kept that no longer exists

- **Parent / sub-features:** child of DSG-37500, children DSG-37501.1 (the gap), DSG-37501.2 (the reader), DSG-37501.3 (limits)
- **What it does:** Opens a page at its top when the block a reader stopped at is gone, and never shows them an empty stretch.
- **Rules and edge cases:**
  - 1. A block that is gone sends the reader to the top, on the rule in DSG-36500.
  - 2. The app never shows a reader an empty stretch of page, on the rule in DSG-37504.
  - 3. A reader who lands at the top sees one plain line, on the rule in DSG-37501.
  - 4. The app never changes the page's own blocks for the line, on the rule in DSG-37501.
  - 5. A reader who reads on sees the page from its first block, on the rule in DSG-37500.
  - 6. The app never counts the missing block as a fault in the reader, on the rule in DSG-37504.
  - 7. A reader who reads on sees the place kept fresh, on the rule in DSG-37501.
- **Data:** the reader's own place in the page.
- **API and events:** none.
- **UI:** the page; states: place gone.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-37500.
- **Acceptance:**
  - [ ] Lands at the top.
  - [ ] No empty stretch.
  - [ ] Line shown.
  - [ ] Blocks kept.
  - [ ] Place refreshed.
- **Test plan:** unit (gap path), manual script (delete the block a reader stopped at and reopen).
- **Sources:** our design.
- **Baseline:** no rule covers a kept place that no longer exists at commit 37105ab.
- **Arabic and RTL:** The line reads in the reader's own direction.

### DSG-37502 A place a reader keeps on a page shared for a few days

- **Parent / sub-features:** child of DSG-37500, children DSG-37502.1 (the days), DSG-37502.2 (the reader), DSG-37502.3 (limits)
- **What it does:** Keeps a reader's place only while the page is shared, and never keeps it after the days end.
- **Rules and edge cases:**
  - 1. A place is kept while the page is shared, on the rule in DSG-31300.
  - 2. The app never keeps a reader's place after the days end, on the rule in DSG-37504.
  - 3. A reader who comes back in the days sees the place, on the rule in DSG-37502.
  - 4. The app never changes the page's own sharing for the place, on the rule in DSG-37502.
  - 5. A reader who comes back after sees the page from the top, on the rule in DSG-37500.
  - 6. The app never counts the ended place as an error, on the rule in DSG-37504.
  - 7. A reader who opens the page again sees a fresh place kept, on the rule in DSG-37502.
- **Data:** the reader's own place in the page.
- **API and events:** none.
- **UI:** the page; states: place kept for the days.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-37500.
- **Acceptance:**
  - [ ] Kept in the days.
  - [ ] Gone after.
  - [ ] Place shown.
  - [ ] Sharing kept.
  - [ ] Fresh place works.
- **Test plan:** unit (days path), manual script (read a shared page and come back after the days).
- **Sources:** our design.
- **Baseline:** no rule covers a place kept on a page shared for a few days at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-37503 A place a reader keeps on two devices

- **Parent / sub-features:** child of DSG-37500, children DSG-37503.1 (the devices), DSG-37503.2 (the reader), DSG-37503.3 (limits)
- **What it does:** Keeps each device's own place, and never moves a reader on their phone to where they stopped on a laptop.
- **Rules and edge cases:**
  - 1. Each device keeps its own place, on the rule in DSG-36500.
  - 2. The app never moves a reader on one device to another device's place, on the rule in DSG-37504.
  - 3. A reader who switches sees each place named, on the rule in DSG-37503.
  - 4. The app never changes the page's own blocks for the place, on the rule in DSG-37503.
  - 5. A reader who reads on sees the same blocks on both, on the rule in DSG-37500.
  - 6. The app never counts the two places as two pages, on the rule in DSG-37504.
  - 7. A reader who wants one place everywhere sees a plain setting, on the rule in DSG-37503.
- **Data:** the reader's own place in the page.
- **API and events:** none.
- **UI:** the page; states: place per device.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-37500.
- **Acceptance:**
  - [ ] Each device separate.
  - [ ] Nothing moved across.
  - [ ] Places named.
  - [ ] Blocks kept.
  - [ ] Setting offered.
- **Test plan:** unit (device path), manual script (read on a laptop and open the same page on a phone).
- **Sources:** our design.
- **Baseline:** no rule covers a place kept on two devices at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-37504 What a kept place never changes

- **Parent / sub-features:** child of DSG-37500, children DSG-37504.1 (the limits), DSG-37504.2 (the reader), DSG-37504.3 (limits)
- **What it does:** Keeps a place a way into a page, and never a change to the page, another reader's place or the sharing.
- **Rules and edge cases:**
  - 1. A place never changes the page's own words, on the rule in DSG-37504.
  - 2. A place never changes the page's own block order, on the rule in DSG-37504.
  - 3. A place never changes another reader's own place, on the rule in DSG-37504.
  - 4. A place never changes the page's own tokens, on the rule in DSG-28200.
  - 5. A place never changes who can open the page, on the rule in DSG-37504.
  - 6. A place never changes what a reader's own search finds, on the rule in DSG-37504.
  - 7. A place never changes the printed sheet's own blocks, on the rule in DSG-32700.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any place.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-37500.
- **Acceptance:**
  - [ ] Words kept.
  - [ ] Order kept.
  - [ ] Other readers kept.
  - [ ] Access kept.
  - [ ] Print kept.
- **Test plan:** unit (no stored change), manual script (keep a place and compare the page).
- **Sources:** our design.
- **Baseline:** no rule covers what a kept place never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
