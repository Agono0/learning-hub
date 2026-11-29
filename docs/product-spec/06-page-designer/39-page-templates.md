# 06.39 Page designer: page templates and starting points

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/components/dashboard/widgets.tsx`, `apps/web/app/globals.css` and the board code. Everything below is our design unless a Sources line says otherwise.

### DSG-3900 Starting a page from a template

- **Parent / sub-features:** child of DSG-200, children DSG-3900.1 (gallery), DSG-3900.2 (copy), DSG-3900.3 (limits)
- **What it does:** Gives a designer a small set of starting layouts so a blank page is not the only way in.
- **Rules and edge cases:**
  - 1. The gallery offers six templates: blank, daily overview, weekly review, habit tracker, reading log and study plan.
  - 2. Choosing a template copies its blocks and settings into a new page; the template itself is never edited by using it.
  - 3. A copied page is independent from the template, and later changes to the template do not reach it.
  - 4. Each template states what it contains in one line before it is chosen.
  - 5. A template with a page source sets that source, and the new page states which source it reads (DSG-3800).
  - 6. Templates are built into the app and are not downloaded, so the gallery works with no connection.
  - 7. A test asserts editing a copied page leaves the template unchanged.
- **Data:** template definitions.
- **API and events:** none.
- **UI:** a gallery shown when a page is created.
- **Repo placement:** board, page templates.
- **Dependencies:** DSG-200.
- **Acceptance:**
  - [ ] Six templates.
  - [ ] Copy is independent.
  - [ ] One line description each.
  - [ ] Gallery works offline.
- **Test plan:** integration (create from each template), unit (independence test).
- **Sources:** our design.
- **Baseline:** `[ ]` no template gallery.
- **Arabic and RTL:** Template names and descriptions are translated; layouts mirror.

### DSG-3901 Saving a page as a template

- **Parent / sub-features:** child of DSG-3900, children DSG-3901.1 (save), DSG-3901.2 (contents), DSG-3901.3 (limits)
- **What it does:** Lets a designer keep a page they like as a reusable starting point, on this device only.
- **Rules and edge cases:**
  - 1. Saving a page as a template is one action in the page menu, and asks for a name of up to 40 characters.
  - 2. A saved template holds block layout and settings, and never holds the page's content, values or bindings (DSG-3805 rule 3).
  - 3. A saved template that references a page source keeps the source reference, and the new page resolves it against the user's own data.
  - 4. Saved templates live on the device and are not synced, not shared and not published to the marketplace.
  - 5. A saved template can be renamed and deleted, and deleting one never touches pages made from it.
  - 6. The gallery shows saved templates above the built-in ones, with a marker distinguishing them.
  - 7. A test asserts a saved template contains no user text and no values.
- **Data:** saved template definitions.
- **API and events:** none.
- **UI:** a save as template action and a marked section in the gallery.
- **Repo placement:** board, page templates.
- **Dependencies:** DSG-3900.
- **Acceptance:**
  - [ ] One action, name up to 40 characters.
  - [ ] Layout and settings only.
  - [ ] Device only, never shared or published.
  - [ ] Delete never touches derived pages.
- **Test plan:** unit (payload shape), integration (create from a saved template).
- **Sources:** our design.
- **Baseline:** `[ ]` no user templates.
- **Arabic and RTL:** Names follow the reader's language and direction.

### DSG-3902 A template that does not fit the page

- **Parent / sub-features:** child of DSG-3900, children DSG-3902.1 (mismatch), DSG-3902.2 (report), DSG-3902.3 (limits)
- **What it does:** Handles the case where a template's blocks cannot all be placed, without silently dropping them.
- **Rules and edge cases:**
  - 1. If a template needs more columns than the page width allows, blocks are reflowed to the available width rather than removed.
  - 2. A block that cannot be placed at all is listed after creation in one line, naming the block and the reason.
  - 3. No block is dropped silently, and the count of placed blocks is stated once.
  - 4. A template that references a source the user does not have places its blocks as unbound with the empty state (DSG-3802).
  - 5. Creation never fails because of a template problem; the page is created with what fits and the report line.
  - 6. The report line can be dismissed and does not reappear on later opens.
  - 7. A test asserts the placed plus unplaced block counts equal the template's block count.
- **Data:** placement report.
- **API and events:** none.
- **UI:** one report line after creation.
- **Repo placement:** board, page templates.
- **Dependencies:** DSG-3900, DSG-3802.
- **Acceptance:**
  - [ ] Reflow before removal.
  - [ ] Unplaced blocks listed with reasons.
  - [ ] No silent drops.
  - [ ] Creation never fails on a template problem.
- **Test plan:** unit (counts equal), integration (narrow width creation).
- **Sources:** our design.
- **Baseline:** `[ ]` no placement handling.
- **Arabic and RTL:** The report line is translated; reflow mirrors for RTL.

### DSG-3903 Templates and the page's own settings

- **Parent / sub-features:** child of DSG-3900, children DSG-3903.1 (settings), DSG-3903.2 (overrides), DSG-3903.3 (limits)
- **What it does:** Decides which page settings a template carries and which the user's own choices always win.
- **Rules and edge cases:**
  - 1. A template carries layout, block settings and the page source reference.
  - 2. A template never carries the page's title, its icon, its sharing state or its guest link (DSG-2900).
  - 3. A template never carries page level access settings, since those belong to the account.
  - 4. A new page from a template starts private, regardless of the template's origin.
  - 5. Density and theme come from the user's settings, not from the template.
  - 6. The template's authoring page keeps its own settings unchanged after being saved as a template.
  - 7. A test asserts a page created from a template is private and untitled until the user names it.
- **Data:** carried and excluded settings lists.
- **API and events:** none.
- **UI:** none beyond creation.
- **Repo placement:** page templates, settings.
- **Dependencies:** DSG-3901.
- **Acceptance:**
  - [ ] Layout, block settings, source carried.
  - [ ] Title, icon, sharing never carried.
  - [ ] New page starts private.
  - [ ] Density and theme from user settings.
- **Test plan:** unit (settings carry test), integration (create and check privacy).
- **Sources:** our design.
- **Baseline:** `[ ]` no settings rules.
- **Arabic and RTL:** Not applicable beyond layout mirroring.

### DSG-3904 Describing a template before use

- **Parent / sub-features:** child of DSG-3900, children DSG-3904.1 (preview), DSG-3904.2 (contents list), DSG-3904.3 (limits)
- **What it does:** Shows what a template will produce before it is chosen, so a user is not surprised by eleven blocks.
- **Rules and edge cases:**
  - 1. Each gallery item shows a small static preview of its layout, drawn from the template definition, not a screenshot.
  - 2. The item lists its block count and the source it reads, in one line.
  - 3. The preview never shows real values and never reads the user's data.
  - 4. The preview mirrors for RTL rather than showing the same layout flipped by the renderer.
  - 5. A template with no source says static blocks only.
  - 6. The preview is at most 120 pixels tall, so the gallery stays scannable.
  - 7. A test asserts opening the gallery performs no source read.
- **Data:** preview definitions.
- **API and events:** none.
- **UI:** gallery items with previews and a contents line.
- **Repo placement:** page templates, board.
- **Dependencies:** DSG-3900.
- **Acceptance:**
  - [ ] Static preview from the definition.
  - [ ] Block count and source stated.
  - [ ] No real values, no data read.
  - [ ] Mirrored for RTL.
- **Test plan:** unit (no read on gallery open), visual check of previews in both directions.
- **Sources:** our design.
- **Baseline:** `[ ]` no previews.
- **Arabic and RTL:** Previews are mirrored; labels translated.

### DSG-3905 What templates do not promise

- **Parent / sub-features:** child of DSG-3900, children DSG-3905.1 (no library), DSG-3905.2 (wording), DSG-3905.3 (limits)
- **What it does:** States that templates are starting points, not a library, a marketplace or a recommendation.
- **Rules and edge cases:**
  - 1. No copy calls the gallery a library, a store or a collection of best practice.
  - 2. No copy says a template is recommended, popular or made by experts.
  - 3. Templates are not published, downloaded or rated, and no copy implies otherwise.
  - 4. The gallery says in one line that a template is a starting point that can be changed freely.
  - 5. No template is presented as the right way to use the product.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no user facing string mentions downloading or rating a template.
- **Data:** statement text.
- **API and events:** none.
- **UI:** one line in the gallery.
- **Repo placement:** strings, page templates.
- **Dependencies:** DSG-3900.
- **Acceptance:**
  - [ ] No library or store wording.
  - [ ] No recommendation claim.
  - [ ] Starting point stated.
  - [ ] No download or rating strings.
- **Test plan:** copy review, unit (string test).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The line is translated with the same limits.
