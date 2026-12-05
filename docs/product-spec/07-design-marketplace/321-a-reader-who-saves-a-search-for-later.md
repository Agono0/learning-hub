# 07.321 Design marketplace: a reader who saves a search for later

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A reader who hides a category from their own results is MKT-23300, an item a reader hides from their saved list is MKT-13700, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-32100 A reader who saves a search for later

- **Parent / sub-features:** child of MKT-23300, children MKT-32100.1 (the saved search), MKT-32100.2 (the reader), MKT-32100.3 (limits)
- **What it does:** Saves a reader's own search so they can run it again, and never tells a publisher what a reader searched for.
- **Rules and edge cases:**
  - 1. A reader saves a search of their own to run again, on the rule in MKT-23300.
  - 2. The app never tells a publisher what a reader searched for, on the rule in MKT-32104.
  - 3. A reader who saves it sees the words they used kept, on the rule in MKT-32100.
  - 4. The app never changes a saved search's own words, on the rule in MKT-32100.
  - 5. A reader who runs it again sees today's listings for those words, on the rule in MKT-32102.
  - 6. The app never counts a saved search as a saved item, on the rule in MKT-32104.
  - 7. A reader who deletes it sees their own saved items kept, on the rule in MKT-32101.
- **Data:** the reader's own saved search.
- **API and events:** none.
- **UI:** the search screen; states: saved.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-23300.
- **Acceptance:**
  - [ ] Saved for the reader.
  - [ ] Publisher sees nothing.
  - [ ] Words kept.
  - [ ] Results current.
  - [ ] Saved items kept on delete.
- **Test plan:** unit (save path), manual script (save a search and run it again a day later).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers a saved search.
- **Arabic and RTL:** The saved words keep the reader's own direction.

### MKT-32101 A saved search that now finds nothing

- **Parent / sub-features:** child of MKT-32100, children MKT-32101.1 (the empty run), MKT-32101.2 (the reader), MKT-32101.3 (limits)
- **What it does:** Says plainly when a saved search finds nothing now, and never widens it to fill the page.
- **Rules and edge cases:**
  - 1. A saved search that finds nothing says so in one plain line, on the rule in MKT-23300.
  - 2. The app never widens a saved search to fill the page, on the rule in MKT-32104.
  - 3. A reader who sees the line sees the words the search used, on the rule in MKT-32101.
  - 4. The app never swaps in listings the reader did not ask for, on the rule in MKT-32101.
  - 5. A reader who edits the words sees results for the new ones, on the rule in MKT-32100.
  - 6. The app never counts an empty run as a broken search, on the rule in MKT-32104.
  - 7. A reader who keeps it sees it saved as before, on the rule in MKT-32101.
- **Data:** the reader's own saved search.
- **API and events:** none.
- **UI:** the search screen; states: nothing found.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-32100.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Nothing widened.
  - [ ] Words shown.
  - [ ] Nothing swapped in.
  - [ ] Saved as before.
- **Test plan:** unit (empty path), manual script (run a saved search after the items are withdrawn).
- **Sources:** our design.
- **Baseline:** no rule covers a saved search that now finds nothing at commit 37105ab.
- **Arabic and RTL:** The line reads in the reader's own direction.

### MKT-32102 A saved search a reader runs again

- **Parent / sub-features:** child of MKT-32100, children MKT-32102.1 (the run), MKT-32102.2 (the reader), MKT-32102.3 (limits)
- **What it does:** Runs a saved search against what the marketplace holds now, and never shows a listing that was withdrawn since.
- **Rules and edge cases:**
  - 1. A saved search runs against what the marketplace holds now, on the rule in MKT-23300.
  - 2. The app never shows a withdrawn listing in a saved search's results, on the rule in MKT-32104.
  - 3. A reader who runs it sees the newest listings first, on the rule in MKT-32102.
  - 4. The app never keeps an old result list for a saved search, on the rule in MKT-32102.
  - 5. A reader who runs it twice sees the same results for the same listings, on the rule in MKT-32100.
  - 6. The app never counts a run as a purchase, on the rule in MKT-32104.
  - 7. A reader who runs it after a publisher changes a price sees the new price, on the rule in MKT-32102.
- **Data:** the reader's own saved search.
- **API and events:** none.
- **UI:** the search screen; states: run again.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-32100.
- **Acceptance:**
  - [ ] Current listings only.
  - [ ] Withdrawn left out.
  - [ ] Newest first.
  - [ ] No old list kept.
  - [ ] New price shown.
- **Test plan:** unit (run path), manual script (run a saved search twice with a price change between).
- **Sources:** our design.
- **Baseline:** no rule covers a saved search a reader runs again at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-32103 A saved search two readers share

- **Parent / sub-features:** child of MKT-32100, children MKT-32103.1 (the share), MKT-32103.2 (the reader), MKT-32103.3 (limits)
- **What it does:** Lets a reader share the words of a saved search, and never shares their own history of running it.
- **Rules and edge cases:**
  - 1. A reader shares the words of a saved search, on the rule in MKT-23300.
  - 2. The app never shares a reader's own history of runs, on the rule in MKT-32104.
  - 3. A reader who shares sees only the words in the share, on the rule in MKT-32103.
  - 4. The app never shares a listing a reader hid from their own results, on the rule in MKT-32103.
  - 5. A second reader who opens it sees their own results for those words, on the rule in MKT-32100.
  - 6. The app never counts a share as a saved search for the second reader, on the rule in MKT-32104.
  - 7. A reader who changes their own saved search sees the share unchanged, on the rule in MKT-32103.
- **Data:** the reader's own saved search.
- **API and events:** none.
- **UI:** the search screen; states: shared.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-32100.
- **Acceptance:**
  - [ ] Words shared.
  - [ ] No run history.
  - [ ] Only words in the share.
  - [ ] Hidden listings stay hidden.
  - [ ] Own search kept.
- **Test plan:** unit (share path), manual script (share a saved search and open it as another reader).
- **Sources:** our design.
- **Baseline:** no rule covers a saved search two readers share at commit 37105ab.
- **Arabic and RTL:** The words keep the sharing reader's own direction.

### MKT-32104 What a saved search never changes

- **Parent / sub-features:** child of MKT-32100, children MKT-32104.1 (the limits), MKT-32104.2 (the reader), MKT-32104.3 (limits)
- **What it does:** Keeps a saved search a reader's own shortcut, and never a change to a listing, a price or what a publisher sees.
- **Rules and edge cases:**
  - 1. A saved search never changes a listing's own words or price, on the rule in MKT-25600.
  - 2. A saved search never changes a publisher's own view of their sales, on the rule in MKT-32104.
  - 3. A saved search never changes a reader's own purchases, on the rule in MKT-32104.
  - 4. A saved search never changes what another reader's search finds, on the rule in MKT-32104.
  - 5. A saved search never changes the marketplace's own ranking of listings, on the rule in MKT-28900.
  - 6. A saved search never changes a listing's own licence, on the rule in MKT-27800.
  - 7. A saved search never changes what the marketplace stores about a reader, on the rule in MKT-32104.
- **Data:** none.
- **API and events:** none.
- **UI:** the search screen; states: any saved search.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-32100.
- **Acceptance:**
  - [ ] Listings kept.
  - [ ] Publisher view kept.
  - [ ] Purchases kept.
  - [ ] Others' results kept.
  - [ ] Ranking kept.
- **Test plan:** unit (no stored change), manual script (save and delete a search and compare listings).
- **Sources:** our design.
- **Baseline:** no rule covers what a saved search never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
