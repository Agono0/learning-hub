# 07.349 Design marketplace: a reader who moves a bought item to another account

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A reader who cannot find an item they bought is MKT-31500, a licence a buyer upgrades is MKT-32900, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-34900 A reader who moves a bought item to another account

- **Parent / sub-features:** child of MKT-32900, children MKT-34900.1 (the move), MKT-34900.2 (the reader), MKT-34900.3 (limits)
- **What it does:** Lets a buyer move an item to another account of their own, and never leaves the item on both.
- **Rules and edge cases:**
  - 1. A buyer moves an item to another account of their own, on the rule in MKT-32900.
  - 2. The app never leaves the item on both accounts, on the rule in MKT-34904.
  - 3. A buyer who moves sees both accounts named in plain words, on the rule in MKT-34900.
  - 4. The app never changes the item's own files for the move, on the rule in MKT-34900.
  - 5. A buyer who looks on the second account sees the item there, on the rule in MKT-34902.
  - 6. The app never counts a move as a second purchase, on the rule in MKT-34904.
  - 7. A buyer who moves back sees it on the first account again, on the rule in MKT-34901.
- **Data:** the buyer's own purchase.
- **API and events:** none.
- **UI:** the purchase record; states: moved.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-32900.
- **Acceptance:**
  - [ ] Item on one account.
  - [ ] Never both.
  - [ ] Both named.
  - [ ] Files kept.
  - [ ] Moving back works.
- **Test plan:** unit (move path), manual script (move an item between two own accounts).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers moving an item to another account.
- **Arabic and RTL:** Direction independent.

### MKT-34901 A buyer who moves an item to someone else's account

- **Parent / sub-features:** child of MKT-34900, children MKT-34901.1 (the other person), MKT-34901.2 (the buyer), MKT-34901.3 (limits)
- **What it does:** Says plainly that an item moves only between the buyer's own accounts, and never hands it to a second person.
- **Rules and edge cases:**
  - 1. A buyer asking to move an item to another person sees one plain line, on the rule in MKT-32900.
  - 2. The app never hands an item to a second person this way, on the rule in MKT-34904.
  - 3. A buyer who asks sees the licence's own rule on sharing, on the rule in MKT-26200.
  - 4. The app never changes the licence for the ask, on the rule in MKT-34901.
  - 5. A buyer who shares the item with someone sees it stay on their own account, on the rule in MKT-34900.
  - 6. The app never counts a refused move as a refund, on the rule in MKT-34904.
  - 7. A buyer who asks twice sees the same plain line, on the rule in MKT-34901.
- **Data:** the buyer's own purchase.
- **API and events:** none.
- **UI:** the purchase record; states: move refused.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-34900.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Nothing handed over.
  - [ ] Licence rule stated.
  - [ ] Licence kept.
  - [ ] Sharing still works.
- **Test plan:** unit (other person path), manual script (ask to move an item to a friend).
- **Sources:** our design.
- **Baseline:** no rule covers moving an item to someone else's account at commit 37105ab.
- **Arabic and RTL:** The line reads in the buyer's own direction.

### MKT-34902 A moved item with an update waiting

- **Parent / sub-features:** child of MKT-34900, children MKT-34902.1 (the update), MKT-34902.2 (the buyer), MKT-34902.3 (limits)
- **What it does:** Keeps an item's own updates coming after a move, and never makes the buyer buy the update again.
- **Rules and edge cases:**
  - 1. Updates keep coming to the account that holds the item, on the rule in MKT-31900.
  - 2. The app never asks a buyer to pay for an update after a move, on the rule in MKT-34904.
  - 3. A buyer who moves sees one plain line that updates follow the item, on the rule in MKT-34902.
  - 4. The app never changes the update's own notes for the move, on the rule in MKT-34902.
  - 5. A buyer who looks sees the update on the second account, on the rule in MKT-34900.
  - 6. The app never counts an update as a new purchase, on the rule in MKT-34904.
  - 7. A buyer who skips an update sees it offered again later, on the rule in MKT-34902.
- **Data:** the buyer's own purchase.
- **API and events:** none.
- **UI:** the purchase record; states: update after a move.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-34900.
- **Acceptance:**
  - [ ] Updates follow.
  - [ ] Nothing to pay again.
  - [ ] Line shown.
  - [ ] Notes kept.
  - [ ] Offered again later.
- **Test plan:** unit (update path), manual script (move an item with an update waiting).
- **Sources:** our design.
- **Baseline:** no rule covers a moved item with an update waiting at commit 37105ab.
- **Arabic and RTL:** Direction follows the buyer's own reading direction.

### MKT-34903 A buyer whose first account closes after a move

- **Parent / sub-features:** child of MKT-34900, children MKT-34903.1 (the closing), MKT-34903.2 (the buyer), MKT-34903.3 (limits)
- **What it does:** Keeps the item on the second account when the first closes, and never loses it with the account that no longer exists.
- **Rules and edge cases:**
  - 1. An item stays on the second account when the first closes, on the rule in MKT-32900.
  - 2. The app never loses an item with an account that closes, on the rule in MKT-34904.
  - 3. A buyer who closes the first account sees one plain line that the item stays, on the rule in MKT-34903.
  - 4. The app never changes the item's own licence for the closing, on the rule in MKT-26200.
  - 5. A buyer who looks on the second account sees the item as before, on the rule in MKT-34900.
  - 6. The app never counts the closing as a refund, on the rule in MKT-34904.
  - 7. A buyer who cannot get into the second account sees the way to ask for help, on the rule in MKT-34903.
- **Data:** the buyer's own purchase.
- **API and events:** none.
- **UI:** the purchase record; states: first account closed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-34900.
- **Acceptance:**
  - [ ] Item kept.
  - [ ] Nothing lost.
  - [ ] Line shown.
  - [ ] Licence kept.
  - [ ] Help route shown.
- **Test plan:** unit (closing path), manual script (close the first account after a move).
- **Sources:** our design.
- **Baseline:** no rule covers a first account closing after a move at commit 37105ab.
- **Arabic and RTL:** The line reads in the buyer's own direction.

### MKT-34904 What a move never changes

- **Parent / sub-features:** child of MKT-34900, children MKT-34904.1 (the limits), MKT-34904.2 (the buyer), MKT-34904.3 (limits)
- **What it does:** Keeps a move a change of which account holds an item, and never a change to the item, its licence or what the buyer paid.
- **Rules and edge cases:**
  - 1. A move never changes the item's own files, on the rule in MKT-34904.
  - 2. A move never changes the listing's own licence kind, on the rule in MKT-26200.
  - 3. A move never changes the support period, on the rule in MKT-33300.
  - 4. A move never changes what the buyer paid, on the rule in MKT-34904.
  - 5. A move never changes what a search finds about the item, on the rule in MKT-28900.
  - 6. A move never changes another buyer's own purchase, on the rule in MKT-34904.
  - 7. A move never changes the refund window, on the rule in MKT-32500.
- **Data:** none.
- **API and events:** none.
- **UI:** the purchase record; states: any move.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-34900.
- **Acceptance:**
  - [ ] Files kept.
  - [ ] Licence kept.
  - [ ] Support kept.
  - [ ] Paid amount kept.
  - [ ] Refund window kept.
- **Test plan:** unit (no stored change), manual script (move an item and compare it).
- **Sources:** our design.
- **Baseline:** no rule covers what a move never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
