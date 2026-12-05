# 07.56 Design marketplace: what the app remembers about what a reader downloaded

Repo checked at commit ee1357e1. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts` and the installed items code. Everything below is our design unless a Sources line says otherwise. Installed items are MKT-3100s; this covers the record of downloads and removals, and touches the purchase receipts kept separately.

### MKT-5600 The list of what a reader has installed and removed

- **Parent / sub-features:** child of MKT-3100, children MKT-5600.1 (contents), MKT-5600.2 (removed), MKT-5600.3 (limits)
- **What it does:** Lets a reader find an item they removed without hunting through categories again.
- **Rules and edge cases:**
  - 1. The app keeps a list of items the reader installed, with the date they installed each one and whether it is installed now.
  - 2. A removed item stays on the list marked as removed, with the date it was removed.
  - 3. The list holds no free items that were never installed, since a reader cannot download without installing.
  - 4. The list is per account and appears on the account's own device list, never on another person's.
  - 5. An item withdrawn by its publisher stays on the list marked as no longer available, with no install control.
  - 6. A test asserts a removed item stays listed and that a withdrawn item has no install control.
  - 7. A test asserts the list is per account.
- **Data:** install and removal events.
- **API and events:** none.
- **UI:** a list on the account screen.
- **Repo placement:** marketplace pages, account.
- **Dependencies:** MKT-3100.
- **Acceptance:**
  - [ ] Install and removal dates.
  - [ ] Removed items kept.
  - [ ] Withdrawn marked.
  - [ ] Per account.
- **Test plan:** unit (list building), integration (install then remove).
- **Sources:** our design.
- **Baseline:** `[ ]` no history list.
- **Arabic and RTL:** Dates use locale digits.

### MKT-5601 Removing an entry from that list

- **Parent / sub-features:** child of MKT-5600, children MKT-5601.1 (delete), MKT-5601.2 (effect), MKT-5601.3 (limits)
- **What it does:** Lets a reader clear an entry they no longer want to see, without touching anything else.
- **Rules and edge cases:**
  - 1. A removed item's entry can be deleted from the list, and an installed item's entry cannot.
  - 2. Deleting an entry removes the install and removal dates for that item and nothing else.
  - 3. A receipt for a paid item is kept after the entry is deleted, since a receipt is a purchase record kept separately.
  - 4. Deleting an entry never uninstalls anything, since the item is already removed.
  - 5. A deleted entry reappears if the item is installed again, with the new install date.
  - 6. A test asserts a receipt survives and that an installed item's entry cannot be deleted.
  - 7. A test asserts reinstalling brings the entry back.
- **Data:** history entries, receipts.
- **API and events:** none.
- **UI:** a delete action per removed entry.
- **Repo placement:** marketplace pages, account.
- **Dependencies:** MKT-5600.
- **Acceptance:**
  - [ ] Removed entries deletable.
  - [ ] Installed entries not.
  - [ ] Receipts kept.
  - [ ] Entry returns on reinstall.
- **Test plan:** unit (delete path), integration (delete then reinstall).
- **Sources:** our design.
- **Baseline:** `[ ]` no delete rule.
- **Arabic and RTL:** Not applicable.

### MKT-5602 Clearing the whole list

- **Parent / sub-features:** child of MKT-5600, children MKT-5602.1 (clear), MKT-5602.2 (confirm), MKT-5602.3 (limits)
- **What it does:** Lets a reader clear the list in one action while keeping what matters.
- **Rules and edge cases:**
  - 1. Clearing removes every removed entry and keeps every installed one.
  - 2. The confirmation states how many entries will go and that receipts are kept, in one line.
  - 3. Clearing is not undoable and the confirmation says so.
  - 4. Clearing never removes an installed item, an installed item's settings or a receipt.
  - 5. The list states after clearing that it holds only what is installed.
  - 6. A test asserts installed entries survive a clear and receipts are untouched.
  - 7. A test asserts the confirmation gives the count.
- **Data:** history entries.
- **API and events:** none.
- **UI:** a clear action with confirmation.
- **Repo placement:** marketplace pages, account.
- **Dependencies:** MKT-5600.
- **Acceptance:**
  - [ ] Clears removed entries only.
  - [ ] Count in the confirmation.
  - [ ] Receipts kept.
  - [ ] Not undoable, stated.
- **Test plan:** unit (clear path), integration (clear with mixed entries).
- **Sources:** our design.
- **Baseline:** `[ ]` no clear action.
- **Arabic and RTL:** The confirmation is translated with locale digits.

### MKT-5603 What the list is never used for

- **Parent / sub-features:** child of MKT-5600, children MKT-5603.1 (no recommendations), MKT-5603.2 (no publisher view), MKT-5603.3 (limits)
- **What it does:** Keeps a reader's download record from becoming a signal the app acts on or a fact a publisher can see.
- **Rules and edge cases:**
  - 1. The list is never used to recommend items, reorder a category or suggest a scene.
  - 2. A publisher never sees who installed their item, in aggregate or individually, and the list is not shared with them.
  - 3. The list is never used for a count shown on an item page, since there is no install count.
  - 4. The list is not part of any export the app offers, and there is no export of it.
  - 5. The list is not shown to another person even when the reader shares a page or a scene from an installed item.
  - 6. A test asserts no recommendation reads the list and that no export includes it.
  - 7. A test asserts a publisher request returns no install data.
- **Data:** history entries.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** marketplace pages, account.
- **Dependencies:** MKT-5600.
- **Acceptance:**
  - [ ] No recommendations.
  - [ ] Nothing to publishers.
  - [ ] No install count.
  - [ ] Not exported or shared.
- **Test plan:** unit (no read path), integration (publisher view).
- **Sources:** our design.
- **Baseline:** `[ ]` no usage rules.
- **Arabic and RTL:** Not applicable.

### MKT-5604 What the list does not promise

- **Parent / sub-features:** child of MKT-5600, children MKT-5604.1 (not a library), MKT-5604.2 (wording), MKT-5604.3 (limits)
- **What it does:** Keeps the list from reading as a licence or a guarantee that a removed item can be reinstalled.
- **Rules and edge cases:**
  - 1. The list is not a library of owned items and no copy calls it one.
  - 2. It never promises that a removed or withdrawn item can be installed again, since a withdrawn item cannot.
  - 3. A paid item that was removed can be installed again only while it is available, and the entry states when it is not.
  - 4. The list never restores settings for an item that is reinstalled, since removal drops them (MKT-3100).
  - 5. No copy calls the list a purchase history, since receipts are separate.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no string calls the list a library or a purchase history.
- **Data:** statement text.
- **API and events:** none.
- **UI:** one line on the list.
- **Repo placement:** strings.
- **Dependencies:** MKT-5600.
- **Acceptance:**
  - [ ] Not called a library.
  - [ ] No reinstall promise.
  - [ ] Settings not restored.
  - [ ] Not called purchase history.
- **Test plan:** copy review, unit (string test).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The line is translated.
