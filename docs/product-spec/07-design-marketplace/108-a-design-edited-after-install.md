# 07.108 Design marketplace: a design a user changed after installing

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts` and the designer routes. Installing is MKT-9300; removing an install is MKT-10701.

### MKT-10800 Blocks a user changed after installing

- **Parent / sub-features:** child of MKT-9300, children MKT-10800.1 (the edits), MKT-10800.2 (the design's record), MKT-10800.3 (limits)
- **What it does:** Keeps a user's own changes to a design's blocks apart from the design itself.
- **Rules and edge cases:**
  - 1. A block a user changed after installing is the page's block, and the design keeps its own published words.
  - 2. The app never sends a user's changes back to the publisher and never shows them on the listing.
  - 3. A user's changes never change the design's block count on its listing, on the rule in MKT-10200.
  - 4. The app never marks a block as changed from the design and never shows a difference.
  - 5. The app never restores a design's original words over a user's changes, on the rule in MKT-10101.
  - 6. A design's licence covers the design's blocks and says nothing about a user's own words in them, on the rule in MKT-9100.
  - 7. The app never counts how many people changed a design's blocks and never reports it.
- **Data:** blocks, installs.
- **API and events:** none.
- **UI:** the page grid, the installed list.
- **Repo placement:** install path.
- **Dependencies:** MKT-9300.
- **Acceptance:**
  - [ ] Edits belong to the page.
  - [ ] Nothing sent to the publisher.
  - [ ] Listing's count unchanged.
  - [ ] No difference shown.
  - [ ] No restore over the user's words.
- **Test plan:** unit (edit an installed block, read the listing), check the block's words.
- **Sources:** our design.
- **Baseline:** `[ ]` no install record exists; `apps/web/src/lib/plugins.ts` exposes only `ensurePluginsLoaded(): Promise<unknown>`.
- **Arabic and RTL:** Direction follows the page.

### MKT-10801 A user who changed every block

- **Parent / sub-features:** child of MKT-10800, children MKT-10801.1 (the row), MKT-10801.2 (the design's name), MKT-10801.3 (limits)
- **What it does:** Keeps a design's name line on a page where the user replaced all of its words.
- **Rules and edge cases:**
  - 1. A design's name line stays on the page even where the user changed every block under it, and the app never removes it.
  - 2. The user may delete the name line, and the app then shows the page without it and says nothing.
  - 3. The installed list still names the pages the design's blocks sit on, whatever the user wrote in them.
  - 4. The app never treats a fully changed design as a different design.
  - 5. The app never asks the user whether the page still holds the design.
  - 6. A design whose name line was deleted still shows in the installed list with its pages, on the rule in MKT-10700.
  - 7. The app never counts how much of a design a user kept.
- **Data:** blocks, installs.
- **API and events:** none.
- **UI:** the page grid, the installed list.
- **Repo placement:** install path.
- **Dependencies:** MKT-10800.
- **Acceptance:**
  - [ ] Name line stays unless deleted.
  - [ ] Deleting it is silent.
  - [ ] Pages still named in the list.
  - [ ] Design stays one design.
  - [ ] Nothing counted.
- **Test plan:** unit (change every block, then delete the name line), check the installed list.
- **Sources:** our design.
- **Baseline:** `[ ]` no install record exists.
- **Arabic and RTL:** Direction follows the page.

### MKT-10802 A design published again after a user changed it

- **Parent / sub-features:** child of MKT-10802's parent MKT-10800, children MKT-10802.1 (the publisher), MKT-10802.2 (the user), MKT-10802.3 (limits)
- **What it does:** Keeps a publisher's new blocks and a user's older ones from meeting in one page.
- **Rules and edge cases:**
  - 1. A publisher may publish a design with different blocks, and the app never reaches into a page a user built from an earlier one.
  - 2. A user's page keeps the blocks it has and never receives the newer ones, on the rule in MKT-10101.
  - 3. The app never compares a page's blocks with the design's newest and never offers to bring them up to date.
  - 4. A user who installs the newer design gets a new set of blocks and keeps the old ones where they stand.
  - 5. The app never merges two versions of a design's blocks on one page.
  - 6. The app never tells a user that the design they installed has changed, on the rule in MKT-10101.
  - 7. The installed list names the pages a design's blocks sit on without saying which version placed them.
- **Data:** blocks, installs.
- **API and events:** none.
- **UI:** the page grid.
- **Repo placement:** install path.
- **Dependencies:** MKT-10800.
- **Acceptance:**
  - [ ] Pages never reached into.
  - [ ] Old blocks stay.
  - [ ] No update offer.
  - [ ] New install makes new blocks.
  - [ ] No version shown.
- **Test plan:** unit (publish again, read an older page), check a second install.
- **Sources:** our design.
- **Baseline:** `[ ]` no install record and no design version exist.
- **Arabic and RTL:** Direction independent.

### MKT-10803 A user who deletes a design's blocks and installs it again

- **Parent / sub-features:** child of MKT-10800, children MKT-10803.1 (the second install), MKT-10803.2 (the first page), MKT-10803.3 (limits)
- **What it does:** Keeps a second install of one design from disturbing the page where the first one's blocks were deleted.
- **Rules and edge cases:**
  - 1. Installing a design again puts its blocks where the user chooses, and the app never returns them to a page they were deleted from.
  - 2. The app never counts the pages a design's blocks were deleted from.
  - 3. A page whose design blocks were deleted keeps its own blocks and its gap as they were.
  - 4. The installed list shows the pages that hold the design's blocks now, and never one that held them before.
  - 5. The app never asks the user whether they meant to delete the blocks.
  - 6. A design installed again appears once in the installed list, since an install is per design and not per page.
  - 7. The app never marks the second install as a reinstall.
- **Data:** installs, blocks.
- **API and events:** none.
- **UI:** the installed list, the page grid.
- **Repo placement:** install path.
- **Dependencies:** MKT-10800.
- **Acceptance:**
  - [ ] Blocks go where the user chooses.
  - [ ] No deleted page named.
  - [ ] Page keeps its own blocks.
  - [ ] One row per design.
  - [ ] No reinstall mark.
- **Test plan:** unit (delete blocks, install again), check the installed list.
- **Sources:** our design.
- **Baseline:** `[ ]` no install record exists.
- **Arabic and RTL:** Direction independent.

### MKT-10804 What a changed install does not do

- **Parent / sub-features:** child of MKT-10800, children MKT-10804.1 (no publishing), MKT-10804.2 (no notice), MKT-10804.3 (limits)
- **What it does:** Keeps a user's changed page from becoming a design anyone can install.
- **Rules and edge cases:**
  - 1. A page built on a design cannot be published as a design, under either licence choice, on the rule in MKT-9101.
  - 2. The app never turns a page's blocks into a listing and never offers to.
  - 3. A user's changes never reach the publisher and never appear in the design's preview.
  - 4. The app never tells a publisher how many users changed their design's blocks.
  - 5. The app never shows a user's page in the marketplace's previews.
  - 6. The app never counts a user's changed blocks as an install of anything.
  - 7. The help states in one sentence that a design's blocks become the page's blocks once installed.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-10800.
- **Acceptance:**
  - [ ] No publishing a page as a design.
  - [ ] Nothing reaches the publisher.
  - [ ] No counts.
  - [ ] Page never in previews.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no publish path from a page.
- **Sources:** our design.
- **Baseline:** `[ ]` no listing and no install record exist.
- **Arabic and RTL:** The sentence is translated.
