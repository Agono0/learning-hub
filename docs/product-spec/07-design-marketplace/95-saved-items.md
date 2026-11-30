# 07.95 Design marketplace: items a reader keeps

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts` and the marketplace routes. Installing is MKT-8500; the order of results is MKT-9400.

### MKT-9500 Saving an item for later

- **Parent / sub-features:** child of MKT-8300, children MKT-9500.1 (the save), MKT-9500.2 (the list), MKT-9500.3 (limits)
- **What it does:** Lets a reader keep an item in a list of their own without installing it.
- **Rules and edge cases:**
  - 1. Saving an item puts it in one saved list, newest first, and the app never saves an item on its own.
  - 2. Saving is one press and shows on the listing at once, and the app never asks the reader to confirm.
  - 3. A saved item stays saved when the reader leaves the app and comes back.
  - 4. A saved item the publisher unpublishes stays in the list and is marked as no longer available, rather than vanishing.
  - 5. The app never tells a publisher how many readers saved an item and never shows a save count anywhere.
  - 6. Saving an item never installs it and never opens its preview.
  - 7. A reader can unsave an item in one press, and the app removes it from the list without a question.
- **Data:** saved items.
- **API and events:** none.
- **UI:** the listing page, the saved list.
- **Repo placement:** marketplace listing.
- **Dependencies:** MKT-8300.
- **Acceptance:**
  - [ ] One saved list.
  - [ ] One press, no confirmation.
  - [ ] Kept across visits.
  - [ ] Unpublished item marked.
  - [ ] No save counts.
- **Test plan:** unit (save, unsave, unpublish a saved item), check the list order.
- **Sources:** our design.
- **Baseline:** `[ ]` no listing and no saved list exist; `apps/web/src/lib/plugins.ts` exposes only `ensurePluginsLoaded(): Promise<unknown>`.
- **Arabic and RTL:** The list mirrors and names follow their own direction.

### MKT-9501 A saved list that fills up

- **Parent / sub-features:** child of MKT-9500, children MKT-9501.1 (the cap), MKT-9501.2 (finding), MKT-9501.3 (limits)
- **What it does:** Keeps a saved list usable when a reader saves a great many items.
- **Rules and edge cases:**
  - 1. A saved list holds at most one hundred items, and the app refuses the next save in one line with the count.
  - 2. The list searches names as the marketplace does, and never searches the words inside an item.
  - 3. The list shows each item's name, its publisher and whether it is installed, in one row per item.
  - 4. A reader can remove several items in one action, and the app asks once before removing more than one.
  - 5. The app never sorts the list by anything but the save, and offers no sorting control.
  - 6. A saved item that was installed and later uninstalled shows as not installed and stays saved.
  - 7. The list never shows a count of saved items on the marketplace's own screen.
- **Data:** saved items.
- **API and events:** none.
- **UI:** the saved list.
- **Repo placement:** marketplace listing.
- **Dependencies:** MKT-9500.
- **Acceptance:**
  - [ ] Hundred item cap.
  - [ ] Names searched.
  - [ ] One row per item.
  - [ ] One question for a multi removal.
  - [ ] Saved order only.
- **Test plan:** unit (cap, multi removal), check the list after an uninstall.
- **Sources:** our design.
- **Baseline:** `[ ]` no saved list exists.
- **Arabic and RTL:** Rows mirror and the search box takes the reader's direction.

### MKT-9502 Saving from a shared link

- **Parent / sub-features:** child of MKT-9500, children MKT-9502.1 (the link), MKT-9502.2 (signed out), MKT-9502.3 (limits)
- **What it does:** Decides what happens when a reader meets an item through a link rather than through browsing.
- **Rules and edge cases:**
  - 1. An item opened from a link saves as any item does, and the app never asks where the reader found it.
  - 2. Where a reader is signed out, the save is refused in one line and the item stays readable.
  - 3. The app never saves an item in a browser's own storage for a signed out reader.
  - 4. A link to an item the reader already saved opens the listing with the save shown as it stands.
  - 5. The app never records who shared a link and never names a sharer on the listing.
  - 6. A link to an unpublished item shows one line and offers no save.
  - 7. The app never turns a link into an install, and the reader chooses the install.
- **Data:** saved items.
- **API and events:** none.
- **UI:** the listing page.
- **Repo placement:** marketplace listing.
- **Dependencies:** MKT-9500.
- **Acceptance:**
  - [ ] Saves from a link.
  - [ ] Refused when signed out.
  - [ ] No storage for a signed out reader.
  - [ ] No sharer recorded.
  - [ ] Unpublished link offers no save.
- **Test plan:** unit (save signed out, open an unpublished link), check the signed out path.
- **Sources:** our design.
- **Baseline:** `[ ]` no saved list and no listing route exist.
- **Arabic and RTL:** The line is translated.

### MKT-9503 A saved item that changes

- **Parent / sub-features:** child of MKT-9500, children MKT-9503.1 (changes), MKT-9503.2 (the notice), MKT-9503.3 (limits)
- **What it does:** Keeps a saved item's listing current without telling the reader about every change.
- **Rules and edge cases:**
  - 1. A saved item's row shows the item's current name and its current licence, not the ones it had when it was saved.
  - 2. The app never tells a reader that a saved item changed, and keeps no mark for a changed item.
  - 3. A saved item that was unpublished shows as unavailable, and the app does not remove it from the list.
  - 4. A saved item whose surfaces the app no longer has shows the same line the listing shows, on the rule in MKT-8901.
  - 5. The app never keeps a copy of an item's words in the saved list, so the list always reads from the listing.
  - 6. A reader's saved item never counts as an install and never appears in the installed list.
  - 7. The app never tells a publisher that a reader saved an item and then installed it.
- **Data:** saved items, listings.
- **API and events:** none.
- **UI:** the saved list.
- **Repo placement:** marketplace listing.
- **Dependencies:** MKT-9500.
- **Acceptance:**
  - [ ] Current name and licence shown.
  - [ ] No change notice.
  - [ ] Unavailable item marked.
  - [ ] No copy of the item's words.
  - [ ] Saved is not installed.
- **Test plan:** unit (rename a saved item, unpublish it), check the saved row.
- **Sources:** our design.
- **Baseline:** `[ ]` no saved list exists.
- **Arabic and RTL:** Direction independent.

### MKT-9504 What saving does not do

- **Parent / sub-features:** child of MKT-9500, children MKT-9504.1 (no sharing), MKT-9504.2 (no notices), MKT-9504.3 (limits)
- **What it does:** Keeps a saved list private to its reader.
- **Rules and edge cases:**
  - 1. A saved list is never shared with another person and the app offers no way to share one.
  - 2. The app never sends a notice about a saved item, by mail, by message or in the app.
  - 3. The app never shows a saved list on a publisher's page or beside a listing.
  - 4. No copy calls the saved list a wishlist, a collection or a cart, since nothing is bought.
  - 5. The app never turns a saved list into a design and never lets a reader publish one.
  - 6. A saved list is kept with the reader's account and never on the device alone, so it is there on another device.
  - 7. The help states in one sentence that saving keeps an item in a list the reader alone sees.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-9500.
- **Acceptance:**
  - [ ] Never shared.
  - [ ] No notices.
  - [ ] Not shown to publishers.
  - [ ] Wording avoids shop terms.
  - [ ] Follows the account.
- **Test plan:** copy review, check the list is read from the account on a second device.
- **Sources:** our design.
- **Baseline:** `[ ]` no saved list exists.
- **Arabic and RTL:** The sentence is translated.
