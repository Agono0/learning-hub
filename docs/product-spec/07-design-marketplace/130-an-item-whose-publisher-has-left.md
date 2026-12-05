# 07.130 Design marketplace: an item whose publisher has left

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Items are shaped by `communityItemSchema` in `packages/core/src/online/index.ts` and stored through `packages/db/src/repos/online.ts`. Withdrawal is MKT-9900 and the install of an item is MKT-9300.

### MKT-13000 An item whose publisher closed their account

- **Parent / sub-features:** child of MKT-9000, children MKT-13000.1 (the listing), MKT-13000.2 (the page), MKT-13000.3 (limits)
- **What it does:** Keeps an item people already installed working when the person who published it closes their account.
- **Rules and edge cases:**
  - 1. An item whose publisher closed their account keeps working on every page it was installed into and the app never removes it from a page.
  - 2. The app never shows the publisher's name once the account is closed and shows no name in its place.
  - 3. The app never shows a line saying the publisher has left.
  - 4. The item stays out of search results and off the front page, on the rule in MKT-9400.
  - 5. The app never offers an install of that item to a user who does not have it.
  - 6. The app keeps the item's own design and never substitutes another publisher's design for it.
  - 7. A page holding that item opens as it did and the app never marks the page as broken.
- **Data:** items.publisher_id becomes null on account closure; items.status stays `installed_only`; migration 040.
- **API and events:** GET `/api/marketplace/items/:id` returns the item with no publisher; emits `marketplace.item.orphaned`.
- **UI:** the installed item in a page; states: working, no publisher name, not listed.
- **Repo placement:** core marketplace module `packages/core/src/online/index.ts`, db repo `packages/db/src/repos/online.ts`, web page for the item (path unknown at 37105ab).
- **Dependencies:** MKT-9000, MKT-9300, MKT-9400.
- **Acceptance:**
  - [ ] Installed items keep working.
  - [ ] No publisher name.
  - [ ] No line about the publisher.
  - [ ] Not listed or offered.
  - [ ] Page opens normally.
- **Test plan:** unit (item with no publisher), handler test (GET an orphaned item), manual script (close a publisher account, open a page holding the item).
- **Sources:** our design.
- **Baseline:** `[ ]` `communityItemSchema` in `packages/core/src/online/index.ts` requires a publisher at commit 37105ab and carries no state for an item without one.
- **Arabic and RTL:** Direction independent; a missing name leaves no empty gap on either side.

### MKT-13001 An item whose publisher stopped updating it

- **Parent / sub-features:** child of MKT-13000, children MKT-13001.1 (the item), MKT-13001.2 (the words), MKT-13001.3 (limits)
- **What it does:** Lets an item keep working after its publisher stops shipping updates, without the app calling it broken.
- **Rules and edge cases:**
  - 1. An item whose publisher stopped updating it keeps the design it was installed with and the app never blocks it.
  - 2. The app never shows a warning about an old item and never shows the date of its last update.
  - 3. The app never installs an item whose design needs a part of the app that is not there, on the rule in MKT-12000.
  - 4. An item that has not changed for a year stays listed and the app never hides it for age.
  - 5. The app never marks an item as abandoned and never asks the publisher to update it.
  - 6. A user who removes the item and installs it again gets the same design.
  - 7. The app never changes an installed item when the publisher ships a new design, on the rule in MKT-9800.
- **Data:** items.updated_at read only for the app's own sorting; no new column.
- **API and events:** none.
- **UI:** the item page; states: listed, installed, no update note.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-13000, MKT-12000, MKT-9800.
- **Acceptance:**
  - [ ] Item keeps working.
  - [ ] No warning or date.
  - [ ] Missing part blocks install.
  - [ ] Old item still listed.
  - [ ] Reinstall gives the same design.
- **Test plan:** unit (item with an old timestamp), manual script (reinstall an item twice).
- **Sources:** our design.
- **Baseline:** `[ ]` no age rule exists for an item at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-13002 A publisher who leaves an item behind

- **Parent / sub-features:** child of MKT-13000, children MKT-13002.1 (the notice), MKT-13002.2 (the item), MKT-13002.3 (limits)
- **What it does:** Lets a publisher close their account knowing what happens to the items they published.
- **Rules and edge cases:**
  - 1. A publisher who closes their account sees one sentence saying their items stay installed on other people's pages and stop being listed.
  - 2. The app never deletes an item from another user's page when its publisher leaves.
  - 3. The app never moves an item to another publisher and never offers it to one.
  - 4. The app never asks the publisher to hand the item over before closing.
  - 5. A publisher who closes their account cannot take an item back afterwards, on the rule in MKT-9900.
  - 6. The app never shows the closing publisher a count of other people's installs.
  - 7. The app never keeps the publisher's name on an item after the account is closed.
- **Data:** items.publisher_id set to null; items.status `installed_only`.
- **API and events:** DELETE `/api/account` returns the number of items affected; emits `marketplace.item.orphaned` per item.
- **UI:** the account closing screen; states: items listed, items affected, nothing published.
- **Repo placement:** core marketplace module, web handler for account closure (path unknown), db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-13000, MKT-9900.
- **Acceptance:**
  - [ ] One sentence shown.
  - [ ] Installs kept elsewhere.
  - [ ] No hand over step.
  - [ ] No install count shown.
  - [ ] Name removed.
- **Test plan:** handler test (account closure with two items), copy review, manual script (close a test account).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/online/index.ts` has no rule for a publisher leaving at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.

### MKT-13003 An item a publisher asks to take back

- **Parent / sub-features:** child of MKT-13000, children MKT-13003.1 (the ask), MKT-13003.2 (the page), MKT-13003.3 (limits)
- **What it does:** Answers a publisher who wants an item removed from other people's pages after it has been installed.
- **Rules and edge cases:**
  - 1. A publisher who asks to take an item back is told in one sentence that items already installed stay on those pages.
  - 2. The app never reaches into another user's page and never removes an installed item on a publisher's ask.
  - 3. The app stops listing the item and stops offering it to anyone new, on the rule in MKT-9900.
  - 4. The app never tells a publisher who has the item installed.
  - 5. The app never shows a count of installs to the publisher after withdrawal.
  - 6. A withdrawn item's page shows one plain sentence and the app never shows a route to install it.
  - 7. The app never asks the user to remove an item a publisher withdrew.
- **Data:** items.status `withdrawn`; migration 040.
- **API and events:** POST `/api/marketplace/items/:id/withdraw`; emits `marketplace.item.withdrawn`.
- **UI:** the publisher's item screen; states: withdrawn, already withdrawn.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-13000, MKT-9900.
- **Acceptance:**
  - [ ] Sentence shown to the publisher.
  - [ ] Other pages untouched.
  - [ ] Listing stops.
  - [ ] No install count.
  - [ ] No install route on the page.
- **Test plan:** handler test (withdraw twice), copy review, manual script (withdraw an installed item).
- **Sources:** our design.
- **Baseline:** `[ ]` `communityItemSchema` in `packages/core/src/online/index.ts` carries a status at commit 37105ab, and no rule covers taking an item back from another user's page.
- **Arabic and RTL:** The sentence is translated.

### MKT-13004 What a missing publisher never changes

- **Parent / sub-features:** child of MKT-13000, children MKT-13004.1 (the page), MKT-13004.2 (the record), MKT-13004.3 (limits)
- **What it does:** Keeps a missing publisher from changing a page, a saved item or a search result in ways the user did not ask for.
- **Rules and edge cases:**
  - 1. A missing publisher never changes how an installed item looks on a page.
  - 2. The app never removes an item from a user's saved list because its publisher left, on the rule in MKT-9500.
  - 3. The app never changes the order of search results to push out items without a publisher.
  - 4. The app never shows an item without a publisher on the front page.
  - 5. The app never reports a missing publisher to anyone and never counts orphaned items in anything the user sees.
  - 6. The app never shows a placeholder name, a dash or an icon in place of the publisher's name.
  - 7. The help states in one sentence that an installed design keeps working if its publisher leaves.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** MKT-13000, MKT-9500.
- **Acceptance:**
  - [ ] Page look unchanged.
  - [ ] Saved item kept.
  - [ ] Search order unchanged.
  - [ ] No placeholder name.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (open a saved item whose publisher left).
- **Sources:** our design.
- **Baseline:** `[ ]` no help sentence about a leaving publisher exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
