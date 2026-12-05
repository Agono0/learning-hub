# 07.206 Design marketplace: an item that replaces another

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. An item's own record is described in `packages/core/src/plugin.ts`, withdrawing an item is MKT-9900, and an item that another item needs is MKT-8200.

### MKT-20600 An item that replaces another

- **Parent / sub-features:** child of MKT-9900, children MKT-20600.1 (the replacement), MKT-20600.2 (the reader), MKT-20600.3 (limits)
- **What it does:** Lets a publisher name one item as the one that carries on from another, and never moves a reader's install without asking.
- **Rules and edge cases:**
  - 1. A publisher can mark an item as the one that replaces another and the app never does it on its own.
  - 2. The app never installs the new item for a reader who has the old one, on the rule in MKT-20601.
  - 3. The app never removes the old item from a reader's device.
  - 4. The app never shows the two items as one item with two pages.
  - 5. The replacement belongs to the same publisher as the item it replaces and the app never lets another publisher claim it, on the rule in MKT-20602.
  - 6. The app never counts the replacement as a new install for a reader who moves to it.
  - 7. The app never changes the old item's own page except to say where it went, on the rule in MKT-20603.
- **Data:** the item's own record with the item it replaces.
- **API and events:** none.
- **UI:** the item page; states: replacement named, not named.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's record.
- **Dependencies:** MKT-9900.
- **Acceptance:**
  - [ ] Publisher sets it.
  - [ ] Nothing installed automatically.
  - [ ] Old item kept.
  - [ ] Two pages kept.
  - [ ] Old page points to the new one.
- **Test plan:** unit (replacement recorded), manual script (mark an item as replaced and open both pages).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds an item's record at commit 37105ab and no rule covers an item that replaces another.
- **Arabic and RTL:** Both items' own names keep their direction.

### MKT-20601 The reader who has the old item installed

- **Parent / sub-features:** child of MKT-20600, children MKT-20601.1 (the reader), MKT-20601.2 (the items), MKT-20601.3 (limits)
- **What it does:** Tells a reader that an item they have carries on in another, and never takes the choice out of their hands.
- **Rules and edge cases:**
  - 1. The reader sees one line on the old item's own page that names the item that carries on, on the rule in MKT-20603.
  - 2. The app never shows the line as a warning about the old item.
  - 3. The app never installs the new item without the reader's own press.
  - 4. A reader who presses it keeps the old item's own settings where the new item can hold them, on the rule in MKT-19700.
  - 5. A reader who keeps the old item keeps it working and the app never stops it, on the rule in MKT-18200.
  - 6. The app never asks the reader again after they said no.
  - 7. The app never counts a reader who said no as one who moved.
- **Data:** none.
- **API and events:** none.
- **UI:** the old item's page; states: line shown, reader moved, reader stayed.
- **Repo placement:** `packages/core/src/plugin.ts` for the two items' records.
- **Dependencies:** MKT-20600.
- **Acceptance:**
  - [ ] One line.
  - [ ] Not a warning.
  - [ ] Nothing installed unasked.
  - [ ] Settings carried where possible.
  - [ ] Old item keeps working.
- **Test plan:** unit (reader choice), manual script (open an item whose publisher named a replacement).
- **Sources:** our design.
- **Baseline:** no rule covers a reader with the old item installed at commit 37105ab.
- **Arabic and RTL:** The line follows the reader's own direction.

### MKT-20602 An item that replaces one another publisher made

- **Parent / sub-features:** child of MKT-20600, children MKT-20602.1 (the claim), MKT-20602.2 (the publisher), MKT-20602.3 (limits)
- **What it does:** Refuses a replacement claim over an item the publisher does not own, and never shows the reader a replacement that is not one.
- **Rules and edge cases:**
  - 1. A publisher can only name an item of their own as the one replaced and the app refuses the claim otherwise, on the rule in MKT-20600.
  - 2. The app never takes another publisher's item out of its own page.
  - 3. The app never shows a reader a claim the app refused.
  - 4. The app never tells the other publisher about the refused claim.
  - 5. A refused claim leaves both items exactly as they were.
  - 6. The app never treats a name that matches another item's name as a claim, on the rule in MKT-18702.
  - 7. The publisher who was refused sees one line and the app never shows it again after they read it.
- **Data:** the item's own record.
- **API and events:** none.
- **UI:** the publisher's own item page; states: claim refused.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's record.
- **Dependencies:** MKT-20600.
- **Acceptance:**
  - [ ] Only own items.
  - [ ] Other page untouched.
  - [ ] Nothing shown to readers.
  - [ ] Nothing told.
  - [ ] One line to the publisher.
- **Test plan:** unit (refused claim), manual script (try to claim another publisher's item).
- **Sources:** our design.
- **Baseline:** no rule covers a replacement claimed over another publisher's item at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-20603 The old item's own page after the replacement

- **Parent / sub-features:** child of MKT-20600, children MKT-20603.1 (the page), MKT-20603.2 (the reader), MKT-20603.3 (limits)
- **What it does:** Keeps an old item's page as it was with one line pointing to the item that carries on, and never empties it.
- **Rules and edge cases:**
  - 1. The old item's page keeps its own description and screenshots and the app never blanks them, on the rule in MKT-5000.
  - 2. One line names the item that carries on and the app never puts it above the item's own name.
  - 3. The app never removes the old item's own install control while it still works.
  - 4. The app never shows the new item's reviews on the old item's page.
  - 5. The old item's own reviews stay where they are, on the rule in MKT-17600.
  - 6. A reader who searches the old item's name still finds its page, on the rule in MKT-19900.
  - 7. The app never redirects the old page to the new one.
- **Data:** the old item's own record.
- **API and events:** none.
- **UI:** the old item's page; states: with a replacement line.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's record.
- **Dependencies:** MKT-20600.
- **Acceptance:**
  - [ ] Page kept.
  - [ ] One line.
  - [ ] Install control kept.
  - [ ] Reviews not mixed.
  - [ ] No redirect.
- **Test plan:** unit (old page content), manual script (open the page of an item that was replaced).
- **Sources:** our design.
- **Baseline:** no rule covers the replaced item's own page at commit 37105ab.
- **Arabic and RTL:** The line follows the page's own direction.

### MKT-20604 A replacement the publisher takes back

- **Parent / sub-features:** child of MKT-20600, children MKT-20604.1 (the change), MKT-20604.2 (the reader), MKT-20604.3 (limits)
- **What it does:** Lets a publisher undo a replacement, and never moves a reader back to an item they left.
- **Rules and edge cases:**
  - 1. A publisher can take the claim back and the old item's page loses its line, on the rule in MKT-20603.
  - 2. The app never moves a reader who already moved to the new item back to the old one.
  - 3. The app never removes the new item from a reader who installed it.
  - 4. The app never tells a reader that the replacement was taken back.
  - 5. The app never keeps the taken-back claim in either item's own record.
  - 6. A reader who looks for the new item still finds it by its own name.
  - 7. The app never counts the change as a new version of either item, on the rule in MKT-11000.
- **Data:** the item's own record.
- **API and events:** none.
- **UI:** the publisher's page; states: claim, no claim.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's record.
- **Dependencies:** MKT-20600.
- **Acceptance:**
  - [ ] Claim removed.
  - [ ] Readers not moved.
  - [ ] Nothing told.
  - [ ] Records clean.
  - [ ] New item still found.
- **Test plan:** unit (claim removed), manual script (take back a replacement and open both pages).
- **Sources:** our design.
- **Baseline:** no rule covers a replacement taken back at commit 37105ab.
- **Arabic and RTL:** Direction independent.
