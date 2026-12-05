# 06.340 Page designer: a page whose own blocks the user separates with a line

**Status:** reachable - `packages/core/src/design-tokens/index.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A page that keeps its own text readable is DSG-9300, a block the user duplicates is DSG-31900, and block data lives in `packages/db/src/repos/canvas.ts`.

### DSG-34000 A page whose own blocks the user separates with a line

- **Parent / sub-features:** child of DSG-9300, children DSG-34000.1 (the line), DSG-34000.2 (the reader), DSG-34000.3 (limits)
- **What it does:** Puts a line between two of the page's own blocks, and never changes the blocks on either side of it.
- **Rules and edge cases:**
  - 1. A user puts a line between two of their own blocks, on the rule in DSG-9300.
  - 2. The app never changes the blocks on either side of it, on the rule in DSG-34004.
  - 3. A user who adds one sees it where it will sit for a reader, on the rule in DSG-34000.
  - 4. The app never changes a line's own length for a block's own width, on the rule in DSG-34000.
  - 5. A reader sees the line between the blocks as the user set it, on the rule in DSG-34002.
  - 6. The app never counts a line as a section heading, on the rule in DSG-34004.
  - 7. A user who removes it sees the blocks close up, on the rule in DSG-34001.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the page; states: line added.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the blocks' own data.
- **Dependencies:** DSG-9300.
- **Acceptance:**
  - [ ] Line sits between.
  - [ ] Blocks kept.
  - [ ] Reader view shown.
  - [ ] Length kept.
  - [ ] Removal works.
- **Test plan:** unit (line path), manual script (add a line between two blocks and read the page).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the blocks' own data at commit 37105ab and no rule covers a line between blocks.
- **Arabic and RTL:** The line follows the page's own direction.

### DSG-34001 A line a reader cannot see

- **Parent / sub-features:** child of DSG-34000, children DSG-34001.1 (the faint line), DSG-34001.2 (the reader), DSG-34001.3 (limits)
- **What it does:** Keeps a line clear enough to see in either theme, and never draws one so faint a reader misses it.
- **Rules and edge cases:**
  - 1. A line stays visible in the light and dark themes, on the rule in DSG-9300.
  - 2. The app never draws a line a reader cannot see, on the rule in DSG-34004.
  - 3. A user who sets one sees it in both themes, on the rule in DSG-34001.
  - 4. The app never changes the page's own theme for a line, on the rule in DSG-34001.
  - 5. A reader in either theme sees the line, on the rule in `packages/core/src/design-tokens/index.ts`.
  - 6. The app never counts a faint line as a missing one, on the rule in DSG-34004.
  - 7. A user who makes it stronger sees it in both themes, on the rule in DSG-34001.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the page; states: line in both themes.
- **Repo placement:** `packages/core/src/design-tokens/index.ts` for the page's own style.
- **Dependencies:** DSG-34000.
- **Acceptance:**
  - [ ] Visible in both.
  - [ ] Nothing invisible.
  - [ ] Both themes shown.
  - [ ] Theme kept.
  - [ ] Stronger line works.
- **Test plan:** unit (theme path), manual script (add a line and read the page in both themes).
- **Sources:** our design.
- **Baseline:** no rule covers a line a reader cannot see at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-34002 A line printed at the page break

- **Parent / sub-features:** child of DSG-34000, children DSG-34002.1 (the break), DSG-34002.2 (the reader), DSG-34002.3 (limits)
- **What it does:** Keeps a line with the block below it on a printed sheet, and never prints it alone at the top of a page.
- **Rules and edge cases:**
  - 1. A line stays with the block below it on a sheet, on the rule in DSG-9300.
  - 2. The app never prints a line alone at the top of a sheet, on the rule in DSG-34004.
  - 3. A user who prints sees the line where it belongs, on the rule in DSG-34002.
  - 4. The app never adds a line the user did not place, on the rule in DSG-34002.
  - 5. A reader who reads the sheets sees the line between the same blocks, on the rule in DSG-34000.
  - 6. The app never counts a moved line as a missing one, on the rule in DSG-34004.
  - 7. A user who prints a shorter page sees the line as placed, on the rule in DSG-34002.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the print preview; states: line at a break.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the blocks' own data.
- **Dependencies:** DSG-34000.
- **Acceptance:**
  - [ ] Line stays with the block.
  - [ ] Nothing alone at the top.
  - [ ] Place kept.
  - [ ] Nothing added.
  - [ ] Shorter page fine.
- **Test plan:** unit (print path), manual script (print a page with a line near a break).
- **Sources:** our design.
- **Baseline:** no rule covers a line printed at a page break at commit 37105ab.
- **Arabic and RTL:** Direction follows the page's own text.

### DSG-34003 A line a guest adds to a page

- **Parent / sub-features:** child of DSG-34000, children DSG-34003.1 (the guest), DSG-34003.2 (the reader), DSG-34003.3 (limits)
- **What it does:** Lets a guest the user shares a page with add a line, and never lets them move the user's own blocks with it.
- **Rules and edge cases:**
  - 1. A guest the user shares a page with adds a line, on the rule in DSG-9300.
  - 2. The app never lets a guest move the user's own blocks, on the rule in DSG-34004.
  - 3. A guest who adds one sees it land where they placed it, on the rule in DSG-34003.
  - 4. The app never changes the user's own lines for a guest's, on the rule in DSG-34003.
  - 5. A reader sees both the user's lines and the guest's, on the rule in DSG-34000.
  - 6. The app never counts a guest's line as the user's own, on the rule in DSG-34004.
  - 7. A user who stops sharing sees the guest's line kept as it was, on the rule in DSG-34003.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the page; states: guest line.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the blocks' own data.
- **Dependencies:** DSG-34000.
- **Acceptance:**
  - [ ] Guest can add one.
  - [ ] Blocks not moved.
  - [ ] Place kept.
  - [ ] Own lines kept.
  - [ ] Line kept after sharing stops.
- **Test plan:** unit (guest path), manual script (add a line as a guest).
- **Sources:** our design.
- **Baseline:** no rule covers a line a guest adds at commit 37105ab.
- **Arabic and RTL:** Direction follows the page's own text.

### DSG-34004 What a line never changes

- **Parent / sub-features:** child of DSG-34000, children DSG-34004.1 (the limits), DSG-34004.2 (the reader), DSG-34004.3 (limits)
- **What it does:** Keeps a line a mark between blocks, and never a change to the blocks, the page's outline or its readers.
- **Rules and edge cases:**
  - 1. A line never changes a block's own words, on the rule in DSG-34004.
  - 2. A line never changes the page's own block order, on the rule in DSG-34004.
  - 3. A line never changes the page's own outline, on the rule in DSG-14500.
  - 4. A line never changes who can read the page, on the rule in DSG-34004.
  - 5. A line never changes what a search finds in the page, on the rule in DSG-27900.
  - 6. A line never changes a reader's own notes or ticks, on the rule in DSG-34004.
  - 7. A line never changes what the app stores about a reader, on the rule in DSG-34004.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any line.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the blocks' own data.
- **Dependencies:** DSG-34000.
- **Acceptance:**
  - [ ] Words kept.
  - [ ] Order kept.
  - [ ] Outline kept.
  - [ ] Readers kept.
  - [ ] Search kept.
- **Test plan:** unit (no stored change), manual script (add and remove a line and compare the page).
- **Sources:** our design.
- **Baseline:** no rule covers what a line never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
