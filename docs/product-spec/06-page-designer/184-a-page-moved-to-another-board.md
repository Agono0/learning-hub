# 06.184 Page designer: a page moved to another board

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. How many pages a board holds is DSG-4900 and who owns a page is DSG-3100. Boards are read through `packages/db/src/repos/canvas.ts`.

### DSG-18400 A page moved to another board

- **Parent / sub-features:** child of DSG-4900, children DSG-18400.1 (the move), DSG-18400.2 (the page), DSG-18400.3 (limits)
- **What it does:** Keeps a page's own content and access when it moves to a board the user runs.
- **Rules and edge cases:**
  - 1. A page moved to another board keeps its blocks, its name and its own direction.
  - 2. The app keeps the page's access list as it was and the app never widens it for the new board.
  - 3. The app never copies the page and leaves the old one behind.
  - 4. The app keeps the page's own address working after the move, on the rule in DSG-18203.
  - 5. The app never shows a line about a move.
  - 6. The app keeps the page's history, on the rule in DSG-2200.
  - 7. A page moved to a board the user only reads is refused in one line and the app never moves it partway.
- **Data:** the page and its board.
- **API and events:** none.
- **UI:** the page menu; states: moved, refused.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-4900, DSG-18203, DSG-2200.
- **Acceptance:**
  - [ ] Content kept.
  - [ ] Access unchanged.
  - [ ] No copy left behind.
  - [ ] Address works.
  - [ ] Refusal is one line.
- **Test plan:** unit (board move), manual script (move a shared page to another board and open it as a guest).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds a page's board at commit 37105ab and no rule covers a move to another board.
- **Arabic and RTL:** The page keeps its own direction on the new board.

### DSG-18401 A board that is already full

- **Parent / sub-features:** child of DSG-18400, children DSG-18401.1 (the limit), DSG-18401.2 (the page), DSG-18401.3 (limits)
- **What it does:** Keeps a move into a full board from losing the page.
- **Rules and edge cases:**
  - 1. A move into a board that holds as many pages as it may is refused and the app never moves the page.
  - 2. The app states the limit in one line and the app never lists the board's pages to explain it.
  - 3. The app keeps the page on its own board as it was.
  - 4. The app never deletes another page to make room, on the rule in DSG-4900.
  - 5. The app never shows a line about a full board on the page itself.
  - 6. The app keeps the page's own history after a refusal.
  - 7. A board with one free place takes one page and refuses the next.
- **Data:** none.
- **API and events:** none.
- **UI:** the page menu; states: refused.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-18400, DSG-4900.
- **Acceptance:**
  - [ ] Move refused.
  - [ ] Limit in one line.
  - [ ] Page stays on its board.
  - [ ] No page deleted.
  - [ ] One place takes one page.
- **Test plan:** unit (board capacity), manual script (fill a board and move one more page into it).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a move into a full board at commit 37105ab.
- **Arabic and RTL:** The line is translated and its number uses the user's digits.

### DSG-18402 A page moved to a board its guests cannot read

- **Parent / sub-features:** child of DSG-18400, children DSG-18402.1 (the guest), DSG-18402.2 (the page), DSG-18402.3 (limits)
- **What it does:** Keeps a move from opening a page to guests the new board was never meant for.
- **Rules and edge cases:**
  - 1. A page moved to a board its guests cannot read keeps its guest link working on the page's own access, on the rule in DSG-2900.
  - 2. The app never widens a link's access for the new board.
  - 3. The app keeps the page's own access list apart from the board's.
  - 4. The app never shows a line about a board to a guest.
  - 5. The app keeps a comment thread readable for the people who had it.
  - 6. The app never tells a guest that the page moved.
  - 7. A page moved back to its old board keeps the same link.
- **Data:** the page's access list.
- **API and events:** none.
- **UI:** the guest page; states: moved.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-18400, DSG-2900.
- **Acceptance:**
  - [ ] Guest link still works.
  - [ ] Access not widened.
  - [ ] Lists kept apart.
  - [ ] No line to guests.
  - [ ] Same link after a move back.
- **Test plan:** unit (guest access after a move), manual script (move a page with a guest link to a private board).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a move and a guest link at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-18403 A page moved twice in one day

- **Parent / sub-features:** child of DSG-18400, children DSG-18403.1 (the second move), DSG-18403.2 (the history), DSG-18403.3 (limits)
- **What it does:** Keeps two moves in a day from duplicating a page or its history.
- **Rules and edge cases:**
  - 1. A page moved twice in a day sits on the board of the second move and the app never leaves a copy on the first.
  - 2. The app keeps one history entry per move, on the rule in DSG-2200.
  - 3. The app never shows the page twice in a list while a move is saving.
  - 4. The app keeps the page's own name unchanged by either move.
  - 5. The app never shows a line about a second move.
  - 6. The app keeps the page's own place among its board's pages after the last move.
  - 7. A move made while the page is open in another window shows there on the next look, on the rule in DSG-17500.
- **Data:** the page's board and history.
- **API and events:** none.
- **UI:** the page menu; states: moved twice.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-18400, DSG-2200, DSG-17500.
- **Acceptance:**
  - [ ] Page on the second board only.
  - [ ] One entry per move.
  - [ ] Not listed twice.
  - [ ] Name unchanged.
  - [ ] Other window catches up.
- **Test plan:** unit (two moves), manual script (move a page twice in a row).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers two moves in one day at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-18404 What a move never does

- **Parent / sub-features:** child of DSG-18400, children DSG-18404.1 (no copy), DSG-18404.2 (no report), DSG-18404.3 (limits)
- **What it does:** Keeps a move from copying a page, changing its access or telling its readers.
- **Rules and edge cases:**
  - 1. A move never copies a page and the app never leaves the old page behind under a new name.
  - 2. The app never changes a page's access list for a move, on the rule in DSG-18402.
  - 3. The app never tells a guest that a page moved.
  - 4. The app never reports which boards a user moves pages between.
  - 5. The app never moves a page on its own at a set time.
  - 6. The app never changes a page's blocks for a move.
  - 7. The help states in one sentence that a move keeps a page as it is.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** DSG-18400, DSG-18402.
- **Acceptance:**
  - [ ] No copy.
  - [ ] Access unchanged.
  - [ ] Guest not told.
  - [ ] Nothing reported.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (move a page and read the help).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a move may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
