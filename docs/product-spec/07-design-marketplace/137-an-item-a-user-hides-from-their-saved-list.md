# 07.137 Design marketplace: an item a user hides from their saved list

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A saved item is MKT-9500 and an item's install is MKT-9300. Items are shaped by `communityItemSchema` in `packages/core/src/online/index.ts`.

### MKT-13700 An item a user hides from the saved list

- **Parent / sub-features:** child of MKT-9500, children MKT-13700.1 (the hide), MKT-13700.2 (the list), MKT-13700.3 (limits)
- **What it does:** Lets a user keep a saved item without it standing in their list, so a list stays the things they mean to use.
- **Rules and edge cases:**
  - 1. An item a user hides stays saved and the app never removes it from the saved items, on the rule in MKT-9500.
  - 2. A hidden item takes no room in the list and the app never shows it greyed out there.
  - 3. The app never hides an item on its own and never hides one for being old.
  - 4. A hidden item stays installed on any page that holds it and the app never takes it off a page.
  - 5. The user unhides an item from the item's own page and the app never asks for a reason.
  - 6. The app never shows a line after an item is hidden.
  - 7. The app never counts hidden items in anything the user sees.
- **Data:** saved_items.hidden (boolean, default false), migration 040.
- **API and events:** PATCH `/api/marketplace/saved/:id` with `hidden`; emits `marketplace.saved.updated`.
- **UI:** the item page; states: saved, hidden, unhidden.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`, web page for saved items (path unknown at 37105ab).
- **Dependencies:** MKT-9500, MKT-9300.
- **Acceptance:**
  - [ ] Item stays saved.
  - [ ] No room in the list.
  - [ ] Installed copies untouched.
  - [ ] One control unhides it.
  - [ ] No line shown.
- **Test plan:** unit (hidden flag round trip), manual script (hide a saved item, look at the list).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/online/index.ts` holds the item shape at commit 37105ab and carries no hidden state for a saved item.
- **Arabic and RTL:** Direction independent.

### MKT-13701 Finding the items a user hid

- **Parent / sub-features:** child of MKT-13700, children MKT-13701.1 (the find), MKT-13701.2 (the show), MKT-13701.3 (limits)
- **What it does:** Gives the user one way back to the items they hid, so a hidden item is not a lost one.
- **Rules and edge cases:**
  - 1. The saved list shows one control with the number of hidden items and the app never lists them in the list itself.
  - 2. The control opens a short list of hidden items with their names and the day each was saved.
  - 3. An item shown from that list comes back in its place in the order and the app never puts it at the end.
  - 4. The app never shows a hidden item's full page inside that list.
  - 5. A saved list with nothing hidden shows no control at all.
  - 6. The app never shows the control on a screen other than the saved list.
  - 7. The app never shows a line after an item comes back.
- **Data:** saved_items.hidden read for the count.
- **API and events:** GET `/api/marketplace/saved` returns the hidden count and the hidden items.
- **UI:** the saved list; states: nothing hidden, some hidden, list open.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`, web page for saved items (path unknown).
- **Dependencies:** MKT-13700.
- **Acceptance:**
  - [ ] One control with a count.
  - [ ] Names and days in the list.
  - [ ] Item back in its place.
  - [ ] No control when nothing is hidden.
  - [ ] No line shown.
- **Test plan:** unit (hidden items returned), UI (the control), manual script (hide two items, show one).
- **Sources:** our design.
- **Baseline:** `[ ]` no hidden state exists at commit 37105ab.
- **Arabic and RTL:** The count uses Arabic numerals under the numbers research file and the days follow the page's own calendar.

### MKT-13702 A hidden item and a search

- **Parent / sub-features:** child of MKT-13700, children MKT-13702.1 (the search), MKT-13702.2 (the words), MKT-13702.3 (limits)
- **What it does:** Keeps a hidden item findable in the marketplace, so hiding it from the saved list does not hide it from the user.
- **Rules and edge cases:**
  - 1. A hidden item still appears in search results and the app never keeps it out of a search.
  - 2. The app never marks a search result as hidden and never shows the user that they hid it.
  - 3. The app never changes the order of results because an item is hidden, on the rule in MKT-9400.
  - 4. An item the user hides and then opens from a search shows as saved and the app never shows it twice in the saved list.
  - 5. The app never asks the user to unhide an item they opened.
  - 6. The app never shows a line about a hidden item in a search.
  - 7. The app never counts hidden items in search results.
- **Data:** none.
- **API and events:** none.
- **UI:** search results; states: hidden item found, opened.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-13700, MKT-9400.
- **Acceptance:**
  - [ ] Still in search.
  - [ ] No hidden mark.
  - [ ] Order unchanged.
  - [ ] No duplicate in the saved list.
  - [ ] No line shown.
- **Test plan:** unit (search over hidden items), manual script (search for a hidden item).
- **Sources:** our design.
- **Baseline:** `[ ]` no hidden state exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-13703 A hidden item on two devices

- **Parent / sub-features:** child of MKT-13700, children MKT-13703.1 (the state), MKT-13703.2 (a conflict), MKT-13703.3 (limits)
- **What it does:** Keeps the hidden state the same on every device the user reads the marketplace from.
- **Rules and edge cases:**
  - 1. An item hidden on one device is hidden on the other and the app never keeps the state on one device alone.
  - 2. A hide made while offline is sent when the device is back online and the app never asks the user to repeat it.
  - 3. A hide on one device and a show on another leave the item shown and the app never shows a conflict.
  - 4. The app never keeps two saved lists and never shows a different list on each device.
  - 5. The app never loses a hide when a device is replaced.
  - 6. The app never shows a line about another device.
  - 7. The app never counts a hide twice when two devices send the same one.
- **Data:** saved_items.hidden with saved_items.updated_at for the last write.
- **API and events:** PATCH `/api/marketplace/saved/:id`; the last write wins.
- **UI:** the saved list; states: hidden, shown, waiting to send.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-13700, MKT-13701.
- **Acceptance:**
  - [ ] Same state on both devices.
  - [ ] Offline hide sent later.
  - [ ] Show wins over hide.
  - [ ] One list, not two.
  - [ ] No line about devices.
- **Test plan:** unit (last write wins), manual script (hide on one device, open the other).
- **Sources:** our design.
- **Baseline:** `[ ]` no hidden state exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-13704 What hiding a saved item never does

- **Parent / sub-features:** child of MKT-13700, children MKT-13704.1 (no removal), MKT-13704.2 (no report), MKT-13704.3 (limits)
- **What it does:** Keeps a hide from reading as a removal, a block or a message to the publisher.
- **Rules and edge cases:**
  - 1. A hide never removes a saved item and the app never treats a hide as a removal.
  - 2. The app never tells a publisher that a user hid their item.
  - 3. The app never reports a hide to anyone and never counts hides in anything a publisher sees.
  - 4. The app never stops an item being installed because it is hidden.
  - 5. The app never shows a hidden item in a recommendation.
  - 6. The app never keeps a hide after the user removes the item and saves it again.
  - 7. The help states in one sentence that hiding keeps a saved item out of the list.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** MKT-13700.
- **Acceptance:**
  - [ ] Item still saved.
  - [ ] Publisher not told.
  - [ ] Nothing reported.
  - [ ] Install still allowed.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no publisher route reads the flag, manual script (hide, remove, save again).
- **Sources:** our design.
- **Baseline:** `[ ]` no hidden state exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
