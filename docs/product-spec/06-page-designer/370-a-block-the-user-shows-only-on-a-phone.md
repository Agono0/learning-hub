# 06.370 Page designer: a block the user shows only on a phone

**Status:** reachable - `packages/core/src/a11y.ts` exists and the import graph reaches it; `packages/core/tests/a11y-wcag.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A page the user reads on a very wide screen is DSG-34800, a page a reader hears with a screen reader is DSG-35800, and page blocks live in `packages/db/src/repos/canvas.ts`.

### DSG-37000 A block the user shows only on a phone

- **Parent / sub-features:** child of DSG-34800, children DSG-37000.1 (the block), DSG-37000.2 (the user), DSG-37000.3 (limits)
- **What it does:** Shows a block on a phone and hides it on a wide screen, and never hides it from a reader who needs it.
- **Rules and edge cases:**
  - 1. A user sets a block to show on a phone only, on the rule in DSG-34800.
  - 2. The app never hides a block a reader needs with no way to reach it, on the rule in DSG-37004.
  - 3. A user who sets it sees which screens it shows on, on the rule in DSG-37000.
  - 4. The app never changes the block's own words for the setting, on the rule in DSG-37000.
  - 5. A reader on a phone sees the block in its place, on the rule in DSG-37002.
  - 6. The app never counts a hidden block as a deleted one, on the rule in DSG-37004.
  - 7. A user who shows it everywhere again sees it on both, on the rule in DSG-37001.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the block editor; states: phone only.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-34800.
- **Acceptance:**
  - [ ] Shows on a phone.
  - [ ] Nothing unreachable.
  - [ ] Screens named.
  - [ ] Words kept.
  - [ ] Showing everywhere works.
- **Test plan:** unit (screen path), manual script (open a phone only block on a laptop).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` stores page blocks at commit 37105ab and no rule covers a block shown on one screen size.
- **Arabic and RTL:** Direction independent.

### DSG-37001 A block a reader reaches on a wide screen through a link

- **Parent / sub-features:** child of DSG-37000, children DSG-37001.1 (the link), DSG-37001.2 (the reader), DSG-37001.3 (limits)
- **What it does:** Opens a phone only block when a reader follows a link straight to it, and never shows a blank page instead.
- **Rules and edge cases:**
  - 1. A link to a phone only block opens the block, on the rule in DSG-34800.
  - 2. The app never shows a blank page for a block that exists, on the rule in DSG-37004.
  - 3. A reader who follows the link sees the block named at the top, on the rule in DSG-37001.
  - 4. The app never changes the page's own order for the open, on the rule in DSG-37001.
  - 5. A reader who reads on sees the page around the block, on the rule in DSG-37000.
  - 6. The app never counts the open as a different page, on the rule in DSG-37004.
  - 7. A reader who closes it sees the page from the top, on the rule in DSG-37001.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the page on a wide screen; states: block opened by link.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-37000.
- **Acceptance:**
  - [ ] Link opens it.
  - [ ] No blank page.
  - [ ] Named at the top.
  - [ ] Order kept.
  - [ ] Closing works.
- **Test plan:** unit (link path), manual script (open a phone only block's link on a laptop).
- **Sources:** our design.
- **Baseline:** no rule covers reaching a hidden block by link at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-37002 A block the user prints even though it shows on a phone only

- **Parent / sub-features:** child of DSG-37000, children DSG-37002.1 (the print), DSG-37002.2 (the user), DSG-37002.3 (limits)
- **What it does:** Says plainly whether a phone only block prints, and never leaves it out of a sheet by surprise.
- **Rules and edge cases:**
  - 1. A phone only block's own print setting is named plainly, on the rule in DSG-34800.
  - 2. The app never leaves a block out of a sheet by surprise, on the rule in DSG-37004.
  - 3. A user who prints sees which blocks go on the sheet, on the rule in DSG-37002.
  - 4. The app never changes the block's own words for the sheet, on the rule in DSG-37002.
  - 5. A reader who reads the sheet sees every block the user kept on it, on the rule in DSG-32700.
  - 6. The app never counts the print setting as a screen setting, on the rule in DSG-37004.
  - 7. A user who keeps it off the sheet sees the sheet without it, on the rule in DSG-37002.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the print preview; states: phone only block on a sheet.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-37000.
- **Acceptance:**
  - [ ] Print setting named.
  - [ ] Nothing missing by surprise.
  - [ ] Blocks listed.
  - [ ] Words kept.
  - [ ] Off the sheet works.
- **Test plan:** unit (print path), manual script (print a page with a phone only block).
- **Sources:** our design.
- **Baseline:** no rule covers printing a phone only block at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-37003 A phone only block a screen reader reaches on a laptop

- **Parent / sub-features:** child of DSG-37000, children DSG-37003.1 (the reader), DSG-37003.2 (the reader), DSG-37003.3 (limits)
- **What it does:** Keeps a hidden block out of a laptop reader's way, and never reads out a block the reader cannot see.
- **Rules and edge cases:**
  - 1. A hidden block stays out of a laptop reader's way, on the rule in DSG-35800.
  - 2. The app never reads out a block the reader cannot see, on the rule in DSG-37004.
  - 3. A reader who moves through the page hears only what shows, on the rule in DSG-37003.
  - 4. The app never changes the block's own words for the reader, on the rule in DSG-37003.
  - 5. A reader who follows a link to it hears it, on the rule in DSG-37000.
  - 6. The app never counts the hidden block as an empty one, on the rule in DSG-37004.
  - 7. A reader who widens the window hears no change, on the rule in DSG-37003.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the page; states: hidden block skipped.
- **Repo placement:** `packages/core/src/a11y.ts` for reader state.
- **Dependencies:** DSG-37000.
- **Acceptance:**
  - [ ] Nothing extra read.
  - [ ] Nothing unseen read out.
  - [ ] Shows only.
  - [ ] Link still reads it.
  - [ ] Window size no change.
- **Test plan:** unit (reader path), manual script (read a page with a phone only block on a laptop).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/a11y.ts` covers reader state at commit 37105ab and no rule covers a hidden block read aloud.
- **Arabic and RTL:** The page reads in the reader's own direction.

### DSG-37004 What a phone only block never changes

- **Parent / sub-features:** child of DSG-37000, children DSG-37004.1 (the limits), DSG-37004.2 (the reader), DSG-37004.3 (limits)
- **What it does:** Keeps a screen setting about where a block shows, and never a change to the block, the page or a reader's own view.
- **Rules and edge cases:**
  - 1. A screen setting never changes the block's own words, on the rule in DSG-37004.
  - 2. A screen setting never changes the page's own block order, on the rule in DSG-37004.
  - 3. A screen setting never changes what a reader's own search finds, on the rule in DSG-37004.
  - 4. A screen setting never changes the page's own tokens, on the rule in DSG-28200.
  - 5. A screen setting never changes the block on a phone that shows it, on the rule in DSG-37004.
  - 6. A screen setting never changes another block's own setting, on the rule in DSG-37004.
  - 7. A screen setting never changes the page's own name, on the rule in DSG-37004.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any screen setting.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-37000.
- **Acceptance:**
  - [ ] Words kept.
  - [ ] Order kept.
  - [ ] Search kept.
  - [ ] Phone view kept.
  - [ ] Other blocks kept.
- **Test plan:** unit (no stored change), manual script (hide a block and compare the page).
- **Sources:** our design.
- **Baseline:** no rule covers what a phone only block never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
