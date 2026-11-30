# 07.103 Design marketplace: two designs on one page

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts` and the designer routes. Installing a design is MKT-9300; surfaces a design needs are MKT-8900.

### MKT-10300 Installing a second design into one page

- **Parent / sub-features:** child of MKT-9300, children MKT-10300.1 (the second install), MKT-10300.2 (the first design's blocks), MKT-10300.3 (limits)
- **What it does:** Adds a second design's blocks to a page that already holds a first design's blocks.
- **Rules and edge cases:**
  - 1. A second install lands after the first design's blocks, and the app never puts the new blocks above them.
  - 2. The first design's blocks keep their words, their surfaces and their order.
  - 3. Each design's name line stands above its own blocks, so a reader can tell where one design ends.
  - 4. The app never merges two designs' blocks and never reorders one design's blocks among the other's.
  - 5. Where the two designs hold blocks of the same kind, both stand as separate blocks, on the rule in MKT-9301.
  - 6. The page's gap and paint stay as the user set them, since neither design carries them.
  - 7. The app never refuses a second install for the page already holding a design.
- **Data:** page, blocks, installs.
- **API and events:** none.
- **UI:** the page grid, the install control.
- **Repo placement:** install path.
- **Dependencies:** MKT-9300.
- **Acceptance:**
  - [ ] Second design lands after the first.
  - [ ] First design untouched.
  - [ ] A name line per design.
  - [ ] No merging or reordering.
  - [ ] Second install never refused for the first.
- **Test plan:** unit (install two designs into one page), read the page's block order.
- **Sources:** our design.
- **Baseline:** `[ ]` no install path exists; `apps/web/src/lib/plugins.ts` exposes only `ensurePluginsLoaded(): Promise<unknown>`.
- **Arabic and RTL:** Block order follows the page's direction.

### MKT-10301 A page holding two designs and one surface clash

- **Parent / sub-features:** child of MKT-10300, children MKT-10301.1 (the clash), MKT-10301.2 (the look), MKT-10301.3 (limits)
- **What it does:** Keeps a page readable when two designs treat the same surface differently.
- **Rules and edge cases:**
  - 1. Each block keeps the surface it was published with, so two designs' blocks may sit on different surfaces on one page.
  - 2. The app never changes one design's surfaces to match the other's and never asks the user to choose between them.
  - 3. Where a design's blocks would leave a page with no page surface block, the app still draws the page paint behind them.
  - 4. The app never draws a divider between two designs and never adds a gap the page's own gap does not give.
  - 5. A page holding two designs keeps one gap between all its blocks, on the rule in DSG-9202.
  - 6. The app never reports that two designs clash and never shows a warning about the page's look.
  - 7. A printed sheet of a page holding two designs draws each block on its own surface, on the rule in DSG-9500.
- **Data:** page, blocks.
- **API and events:** none.
- **UI:** the page grid.
- **Repo placement:** block rendering.
- **Dependencies:** MKT-10300.
- **Acceptance:**
  - [ ] Each block keeps its surface.
  - [ ] No surface changed to match.
  - [ ] One gap across the page.
  - [ ] No clash warning.
  - [ ] Print draws each surface.
- **Test plan:** visual check of a page with two designs in both modes, print preview.
- **Sources:** our design.
- **Baseline:** `[ ]` no page gap setting and no block surface choice exist.
- **Arabic and RTL:** Direction follows the page.

### MKT-10302 Removing one design from a page holding two

- **Parent / sub-features:** child of MKT-10300, children MKT-10302.1 (the removal), MKT-10302.2 (edits), MKT-10302.3 (limits)
- **What it does:** Takes one design's blocks off a page and leaves the other design's blocks standing.
- **Rules and edge cases:**
  - 1. Removing one design's blocks takes its name line with them and leaves the other design's blocks and name line.
  - 2. A block the user edited after the install is kept, on the rule in MKT-9302, and the app says so in one line.
  - 3. The app never removes a block from the other design and never takes a block that sits between the two sets.
  - 4. Removing one design's blocks is one undo step, and undo puts them back in their places.
  - 5. The app never uninstalls either design when blocks come off a page, since an install is not a page.
  - 6. A page left with one design's blocks keeps its gap and its paint as they were.
  - 7. The app never renumbers a design's name line after a removal.
- **Data:** blocks, installs.
- **API and events:** none.
- **UI:** the page grid.
- **Repo placement:** install path.
- **Dependencies:** MKT-10300.
- **Acceptance:**
  - [ ] Only one design's blocks removed.
  - [ ] Edited blocks kept with a line.
  - [ ] One undo step.
  - [ ] Designs stay installed.
  - [ ] Gap and paint kept.
- **Test plan:** unit (remove one design, edit one block first), undo check.
- **Sources:** our design.
- **Baseline:** `[ ]` no install record exists.
- **Arabic and RTL:** Direction independent.

### MKT-10303 A third design and a fourth

- **Parent / sub-features:** child of MKT-10300, children MKT-10303.1 (the cap), MKT-10303.2 (the page), MKT-10303.3 (limits)
- **What it does:** Keeps a page from collecting an endless run of designs.
- **Rules and edge cases:**
  - 1. A page holds blocks from at most three designs, and the app refuses a fourth install in one line with the count.
  - 2. The refusal names the designs already on the page, so the user knows what to remove.
  - 3. The app never counts an installed design whose blocks the user removed, since the page holds no blocks from it.
  - 4. A page's cap counts designs and never blocks, so the page's own block cap still applies on its own, on the rule in DSG-9800.
  - 5. The app never moves a design's blocks to another page to make room.
  - 6. A user who removes one design may install another, and the app does not keep the removed one in the count.
  - 7. The app never shows the count of designs on a page until the cap is reached.
- **Data:** page, installs.
- **API and events:** none.
- **UI:** the page grid, the install control.
- **Repo placement:** install path.
- **Dependencies:** MKT-10300.
- **Acceptance:**
  - [ ] Three design cap.
  - [ ] Refusal names the designs on the page.
  - [ ] Removed designs not counted.
  - [ ] Block cap still applies.
  - [ ] Count shown only at the cap.
- **Test plan:** unit (fourth install refused), check the count after a removal.
- **Sources:** our design.
- **Baseline:** `[ ]` no install record exists.
- **Arabic and RTL:** The line is translated.

### MKT-10304 What two designs on a page do not do

- **Parent / sub-features:** child of MKT-10300, children MKT-10304.1 (no linking), MKT-10304.2 (no shared settings), MKT-10304.3 (limits)
- **What it does:** Keeps designs on one page separate things, with nothing linking them.
- **Rules and edge cases:**
  - 1. The app never links two designs on a page, never keeps them in step and never updates one with the other.
  - 2. A page's settings belong to the page and never to a design, so no design changes a page's gap or paint.
  - 3. The app never merges two designs into one design the user could publish.
  - 4. The app never tells a publisher that their design shares a page with another's.
  - 5. A design's blocks never refer to another design's blocks, and no block holds a link to another design.
  - 6. No copy says designs work together or are made for each other.
  - 7. The help states in one sentence that a page can hold blocks from up to three designs.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-10300.
- **Acceptance:**
  - [ ] No link between designs.
  - [ ] Page settings stay the page's.
  - [ ] No merging into a new design.
  - [ ] Nothing told to publishers.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no cross design reference exists.
- **Sources:** our design.
- **Baseline:** `[ ]` no install record exists.
- **Arabic and RTL:** The sentence is translated.
