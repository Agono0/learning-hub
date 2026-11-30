# 07.93 Design marketplace: installing into a page that already has blocks

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts` and the designer routes under `apps/web/app/`. Plain install is MKT-8500; surfaces a design needs are MKT-8900.

### MKT-9300 Where an installed design lands

- **Parent / sub-features:** child of MKT-8500, children MKT-9300.1 (new page), MKT-9300.2 (an existing page), MKT-9300.3 (limits)
- **What it does:** Puts a design's blocks on a new page by default, and lets the user add them to a page they already have.
- **Rules and edge cases:**
  - 1. Installing a design makes a new page named after the design, and the design's blocks land on it in their published order.
  - 2. A user may choose an existing page instead, and the design's blocks land at the end of that page rather than replacing anything.
  - 3. The app never installs a design over a page's existing blocks and never asks to replace them.
  - 4. A page the user cannot edit is left out of the choice, as the page picker does for a copied block.
  - 5. Where the user installs the same design twice, they get two pages with the same name and the app numbers the second.
  - 6. The install names the design at the top of the new page in one line, and the user can delete that line.
  - 7. The app never changes a design's blocks on install, and the words in them are the publisher's words.
- **Data:** design, page, blocks.
- **API and events:** none.
- **UI:** the install control, the page picker.
- **Repo placement:** install path, designer routes.
- **Dependencies:** MKT-8500.
- **Acceptance:**
  - [ ] New page by default.
  - [ ] Existing page appends.
  - [ ] Nothing replaced.
  - [ ] Read-only pages left out.
  - [ ] Second install numbered.
- **Test plan:** unit (install into an empty page and into a page with blocks), read both pages.
- **Sources:** our design.
- **Baseline:** `[ ]` no install path exists; `apps/web/src/lib/plugins.ts` only loads plugins already present.
- **Arabic and RTL:** The new page takes the user's own language and direction.

### MKT-9301 A design whose blocks clash with a page's own

- **Parent / sub-features:** child of MKT-9300, children MKT-9301.1 (kinds), MKT-9301.2 (surfaces), MKT-9301.3 (limits)
- **What it does:** Adds a design's blocks to a page without changing the page's own appearance settings.
- **Rules and edge cases:**
  - 1. A design's blocks arrive with their own surfaces and padding, and the page's gap and paint stay as the user set them.
  - 2. A design never carries a page gap or a page paint, so installing cannot change how the rest of the page looks.
  - 3. Where a design holds a block kind the user's app does not have, the install stops with one line rather than adding the blocks it can.
  - 4. A design's blocks keep their order among the page's own blocks, and the page's existing blocks are not reordered.
  - 5. The app never merges a design's blocks with the user's blocks that look similar.
  - 6. A design's heading blocks stay headings on the user's page, and the app never demotes one to fit the page's structure.
  - 7. Where a design's blocks would take the page past its block cap, the install is refused in one line and the page is untouched.
- **Data:** design, page.
- **API and events:** none.
- **UI:** the install control.
- **Repo placement:** install path.
- **Dependencies:** MKT-9300.
- **Acceptance:**
  - [ ] Page gap and paint untouched.
  - [ ] Unknown kind stops the install.
  - [ ] Existing blocks not reordered.
  - [ ] No merging of similar blocks.
  - [ ] Cap refusal leaves the page as it was.
- **Test plan:** unit (install into a page with a set gap), check a design with an unknown kind and one past the cap.
- **Sources:** our design.
- **Baseline:** `[ ]` no design record and no page gap setting exist.
- **Arabic and RTL:** Direction comes from the page the blocks land on.

### MKT-9302 Undoing an install

- **Parent / sub-features:** child of MKT-9300, children MKT-9302.1 (undo), MKT-9302.2 (removing later), MKT-9302.3 (limits)
- **What it does:** Takes back an install in one action, whether it made a page or added to one.
- **Rules and edge cases:**
  - 1. An install into a new page is undone by deleting that page, and the design stays installed for the user to use again.
  - 2. An install into an existing page is one undo step that removes the design's blocks and leaves the page's own blocks as they were.
  - 3. The app never removes a block the user edited after the install as part of an undo, and it says in one line that the block stays.
  - 4. Undoing an install never uninstalls the design, since the two are separate.
  - 5. A user who removes a design's blocks by hand keeps the design installed.
  - 6. The app never restores removed blocks on its own and keeps no copy of them.
  - 7. The design's name line goes with the blocks, and the app does not leave it behind.
- **Data:** blocks, installs.
- **API and events:** none.
- **UI:** the page grid, the installed list.
- **Repo placement:** install path.
- **Dependencies:** MKT-9300.
- **Acceptance:**
  - [ ] Undo removes the added blocks.
  - [ ] Edited blocks kept with a line.
  - [ ] Design stays installed.
  - [ ] Removing blocks by hand keeps the install.
  - [ ] Name line removed too.
- **Test plan:** unit (install, edit one block, undo), read the page.
- **Sources:** our design.
- **Baseline:** `[ ]` no install record exists.
- **Arabic and RTL:** The line is translated.

### MKT-9303 Installing a design on a phone

- **Parent / sub-features:** child of MKT-9300, children MKT-9303.1 (the flow), MKT-9303.2 (where it lands), MKT-9303.3 (limits)
- **What it does:** Keeps the install to two steps on a phone, where the page picker would take over the screen.
- **Rules and edge cases:**
  - 1. The install control makes a new page on one press and offers the page choice in a second control beside it.
  - 2. The page picker on a phone covers the lower half of the screen and leaves the listing's name in view.
  - 3. After the install, the app opens the page the blocks landed on, so the user sees what they got.
  - 4. The app never opens the marketplace again after an install, and it never asks the user to rate the design.
  - 5. Where the install fails, the app stays on the listing and says why in one line.
  - 6. A design of more than forty blocks installs as one action, and the app never asks the user to wait through a progress bar on a phone.
  - 7. The installed list is reachable from the marketplace in one press.
- **Data:** design, page.
- **API and events:** none.
- **UI:** the listing page on a phone.
- **Repo placement:** install path.
- **Dependencies:** MKT-9300.
- **Acceptance:**
  - [ ] One press for a new page.
  - [ ] Page choice in a second control.
  - [ ] Opens the page after install.
  - [ ] No rating request.
  - [ ] Failure stays on the listing.
- **Test plan:** device check of both paths on a phone, check a forty block design.
- **Sources:** our design.
- **Baseline:** `[ ]` no install path exists.
- **Arabic and RTL:** The picker mirrors and its names read right to left.

### MKT-9304 What installing does not carry

- **Parent / sub-features:** child of MKT-9300, children MKT-9304.1 (no data), MKT-9304.2 (no settings), MKT-9304.3 (limits)
- **What it does:** Keeps a design to blocks and surfaces, with nothing of the publisher's account travelling with it.
- **Rules and edge cases:**
  - 1. A design carries no blocks with a user's own data in them, such as a checklist's ticks or a page's comments.
  - 2. A design carries no account setting, no habit and no session, so installing never changes how the app behaves.
  - 3. A design carries no images, as MKT-9102 says, so an install never brings a picture onto a user's device.
  - 4. The app never installs a design's sample words into the user's history or journal.
  - 5. The app never sends the user's page names or blocks back to the publisher on an install.
  - 6. A design carries no reminder, no notice and no schedule.
  - 7. The help states in one sentence that installing a design adds blocks to a page and nothing else.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-9300.
- **Acceptance:**
  - [ ] No user data in a design.
  - [ ] No settings carried.
  - [ ] No images.
  - [ ] Nothing sent to the publisher.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check the install payload's fields.
- **Sources:** our design.
- **Baseline:** `[ ]` no design record exists.
- **Arabic and RTL:** The sentence is translated.
