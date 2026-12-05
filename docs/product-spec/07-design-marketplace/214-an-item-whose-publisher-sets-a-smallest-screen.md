# 07.214 Design marketplace: an item whose publisher sets a smallest screen

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. An item a reader cannot install in their region is MKT-19200, a design built for a later app version is MKT-11000, and an item's record is described in `packages/core/src/plugin.ts`.

### MKT-21400 An item whose publisher sets a smallest screen

- **Parent / sub-features:** child of MKT-19200, children MKT-21400.1 (the setting), MKT-21400.2 (the reader), MKT-21400.3 (limits)
- **What it does:** Lets a publisher say an item needs a screen at least a certain size, and never blocks a reader without saying why.
- **Rules and edge cases:**
  - 1. A publisher can set the smallest screen their item works on and the app never sets one for them.
  - 2. A reader whose screen is smaller sees one line that says why the item is out of reach, on the rule in MKT-21401.
  - 3. The app never hides the item from that reader and never shows it as missing, on the rule in MKT-19200.
  - 4. The app never installs an item on a screen smaller than the publisher's own smallest.
  - 5. The app never changes the setting on its own and never raises it for a later version, on the rule in MKT-11000.
  - 6. The app never counts a reader whose screen is too small as one who declined.
  - 7. The setting belongs to the item and the app never applies one item's setting to another.
- **Data:** the item's own smallest screen.
- **API and events:** none.
- **UI:** the item page; states: installable, out of reach.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's record.
- **Dependencies:** MKT-19200.
- **Acceptance:**
  - [ ] Publisher sets it.
  - [ ] One line shown.
  - [ ] Item still found.
  - [ ] Nothing installed.
  - [ ] Per item.
- **Test plan:** unit (screen gate), manual script (open an item whose smallest screen is larger than the phone's).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds an item's record at commit 37105ab and no rule covers a smallest screen.
- **Arabic and RTL:** The line follows the reader's own direction.

### MKT-21401 A reader whose screen is smaller

- **Parent / sub-features:** child of MKT-21400, children MKT-21401.1 (the reader), MKT-21401.2 (the item), MKT-21401.3 (limits)
- **What it does:** Tells a reader plainly that their screen is too small, and never blames the item or the reader.
- **Rules and edge cases:**
  - 1. The line names the screen the item needs and the app never names the reader's own device.
  - 2. The app never shows the reader a control to install anyway, on the rule in MKT-21400.
  - 3. The app never tells the reader to buy another device.
  - 4. The app never shows the line on an item the reader can install.
  - 5. The app never shows the line more than once on one page.
  - 6. The app never counts the reader's own screen size anywhere else, on the rule in MKT-21402.
  - 7. A reader who opens the item on a larger screen sees it as installable, on the rule in MKT-21403.
- **Data:** the item's own smallest screen.
- **API and events:** none.
- **UI:** the item page; states: out of reach.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's record.
- **Dependencies:** MKT-21400.
- **Acceptance:**
  - [ ] Need named.
  - [ ] Device not named.
  - [ ] No install control.
  - [ ] Once per page.
  - [ ] Larger screen works.
- **Test plan:** unit (line shown), manual script (open a gated item on a phone and on a tablet).
- **Sources:** our design.
- **Baseline:** no rule covers the line a reader sees when their screen is too small at commit 37105ab.
- **Arabic and RTL:** The line follows the reader's own direction.

### MKT-21402 The screen size a listing shows

- **Parent / sub-features:** child of MKT-21400, children MKT-21402.1 (the listing), MKT-21402.2 (the reader), MKT-21402.3 (limits)
- **What it does:** Shows a listing's own smallest screen as a fact about the item, and never as a reason to leave the page.
- **Rules and edge cases:**
  - 1. The listing shows the smallest screen the item needs and the app never shows it as a recommendation.
  - 2. The app never shows the reader their own screen beside it.
  - 3. A listing with no smallest screen shows nothing and the app never writes a default.
  - 4. The app never shows the size in a search result, on the rule in MKT-21303.
  - 5. The app never changes the item's own price or version with the setting, on the rule in MKT-6000.
  - 6. The app never shows the setting to a reader who can install the item, on the rule in MKT-21401.
  - 7. The app never translates a size into another unit for a reader, on the rule in MKT-12103.
- **Data:** the item's own smallest screen.
- **API and events:** none.
- **UI:** the listing; states: with and without a size.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's record.
- **Dependencies:** MKT-21400.
- **Acceptance:**
  - [ ] Size shown as a fact.
  - [ ] No default.
  - [ ] Not in results.
  - [ ] Nothing else changed.
  - [ ] Same unit.
- **Test plan:** unit (size on a listing), manual script (open a listing with and without a size).
- **Sources:** our design.
- **Baseline:** no rule covers the screen size a listing shows at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-21403 An installed item after the reader's screen changes

- **Parent / sub-features:** child of MKT-21400, children MKT-21403.1 (the item), MKT-21403.2 (the reader), MKT-21403.3 (limits)
- **What it does:** Keeps an installed item working when a reader moves to a smaller screen, and never takes it off their device.
- **Rules and edge cases:**
  - 1. An installed item keeps working on a smaller screen and the app never removes it, on the rule in MKT-19601.
  - 2. The app never shows the reader a warning about their new screen.
  - 3. The app never stops an item's own update because the reader's screen is now too small, on the rule in MKT-19802.
  - 4. A reader who installs the item on a larger screen again finds their own settings, on the rule in MKT-19700.
  - 5. The app never counts the change of screen as a new install, on the rule in MKT-13204.
  - 6. The app never tells the publisher that a reader's screen changed.
  - 7. The app never changes the item's own smallest screen through a reader's device.
- **Data:** none.
- **API and events:** none.
- **UI:** the item; states: smaller screen.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's record; `packages/db/src/repos/` for the reader's own installs.
- **Dependencies:** MKT-21400.
- **Acceptance:**
  - [ ] Item keeps working.
  - [ ] Nothing removed.
  - [ ] Updates continue.
  - [ ] Settings kept.
  - [ ] Nothing told.
- **Test plan:** unit (installed item on a small screen), manual script (install on a tablet then open on a phone).
- **Sources:** our design.
- **Baseline:** no rule covers an installed item after the screen changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-21404 What a screen size never does

- **Parent / sub-features:** child of MKT-21400, children MKT-21404.1 (the limits), MKT-21404.2 (the reader), MKT-21404.3 (limits)
- **What it does:** Keeps a smallest screen a limit on installing, and never a change to the item or to what a reader sees of it.
- **Rules and edge cases:**
  - 1. A screen size never changes the item's own version, its own price, or its own licence, on the rule in MKT-9100.
  - 2. A screen size never hides the item from search, on the rule in MKT-19900.
  - 3. A screen size never changes an item another item needs, on the rule in MKT-8200.
  - 4. A screen size never appears in a review or in the item's own figure, on the rule in MKT-17600.
  - 5. A screen size never reaches a reader who has not opened the item, on the rule in MKT-21402.
  - 6. A screen size never survives a withdrawal as a separate page, on the rule in MKT-9900.
  - 7. A screen size never changes what a reader who can install the item sees, on the rule in MKT-21401.
- **Data:** the item's own smallest screen.
- **API and events:** none.
- **UI:** the item page; states: any size.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's record.
- **Dependencies:** MKT-21400.
- **Acceptance:**
  - [ ] Nothing else changed.
  - [ ] Still found.
  - [ ] Dependents unaffected.
  - [ ] Not in reviews.
  - [ ] Withdrawal respected.
- **Test plan:** unit (setting has no other effect), manual script (search for a gated item from a phone).
- **Sources:** our design.
- **Baseline:** no rule covers what a screen size never does at commit 37105ab.
- **Arabic and RTL:** Direction independent.
