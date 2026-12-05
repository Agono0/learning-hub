# 07.309 Design marketplace: a reader who shares a listing outside the marketplace

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A listing a reader reaches from a search engine is MKT-28900, an item page shared is MKT-9800, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-30900 A reader who shares a listing outside the marketplace

- **Parent / sub-features:** child of MKT-9800, children MKT-30900.1 (the share), MKT-30900.2 (the publisher), MKT-30900.3 (limits)
- **What it does:** Lets a reader send a listing to a friend in another app, and never sends anything but the item's own public page.
- **Rules and edge cases:**
  - 1. A reader shares a listing in one step to another app, on the rule in MKT-9800.
  - 2. The app never sends anything but the item's own public page, on the rule in MKT-30904.
  - 3. A reader who shares sees the address before it leaves, on the rule in MKT-30900.
  - 4. The app never sends the reader's own account details with a share, on the rule in MKT-30900.
  - 5. A publisher who sees a share sees no reader's own name, on the rule in MKT-30901.
  - 6. The app never counts a share as a sale, on the rule in MKT-30904.
  - 7. A reader whose friend opens the link sees the listing as any other, on the rule in MKT-30902.
- **Data:** the listing's own public page.
- **API and events:** none.
- **UI:** the item page; states: shared.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-9800.
- **Acceptance:**
  - [ ] One step to share.
  - [ ] Public page only.
  - [ ] Address shown.
  - [ ] No account details.
  - [ ] Friend sees the listing.
- **Test plan:** unit (share path), manual script (share a listing into a chat app and open it).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers sharing a listing outside the marketplace.
- **Arabic and RTL:** The address reads left to right.

### MKT-30901 A shared link whose item the publisher withdraws

- **Parent / sub-features:** child of MKT-30900, children MKT-30901.1 (the withdrawal), MKT-30901.2 (the publisher), MKT-30901.3 (limits)
- **What it does:** Says plainly to a friend that the item was withdrawn, and never shows them a page that cannot be bought.
- **Rules and edge cases:**
  - 1. A shared link to a withdrawn item says so in one plain line, on the rule in MKT-30900.
  - 2. The app never shows a friend a buy button for a withdrawn item, on the rule in MKT-30904.
  - 3. A friend who sees the line can look for other items, on the rule in MKT-30901.
  - 4. The app never shows a friend the item's own price after a withdrawal, on the rule in MKT-30901.
  - 5. A publisher who withdraws sees the shared link's own count unchanged, on the rule in MKT-30900.
  - 6. The app never counts a withdrawal as a deleted listing, on the rule in MKT-30904.
  - 7. A publisher who puts the item back sees the link work again, on the rule in MKT-30901.
- **Data:** the listing's own public page.
- **API and events:** none.
- **UI:** the item page; states: withdrawn.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-30900.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] No buy button.
  - [ ] Other items offered.
  - [ ] Price hidden.
  - [ ] Link works after a return.
- **Test plan:** unit (withdrawal path), manual script (share a listing, withdraw it, open the link).
- **Sources:** our design.
- **Baseline:** no rule covers a shared link whose item the publisher withdraws at commit 37105ab.
- **Arabic and RTL:** The line reads in the friend's own direction.

### MKT-30902 A friend who opens the link without an account

- **Parent / sub-features:** child of MKT-30900, children MKT-30902.1 (no account), MKT-30902.2 (the publisher), MKT-30902.3 (limits)
- **What it does:** Shows a listing's own public page to a friend with no account, and never asks them to sign up to read it.
- **Rules and edge cases:**
  - 1. A friend with no account sees the listing's own public page, on the rule in MKT-30900.
  - 2. The app never asks a friend to sign up to read a listing, on the rule in MKT-30904.
  - 3. A friend who wants to buy sees the sign-in step at that point only, on the rule in MKT-30902.
  - 4. The app never shows a friend another reader's own reviews as their own, on the rule in MKT-30902.
  - 5. A publisher who sees the view sees no friend's own details, on the rule in MKT-30900.
  - 6. The app never counts a public view as a sale, on the rule in MKT-30904.
  - 7. A friend who signs up later sees the listing on their own list, on the rule in MKT-30902.
- **Data:** the listing's own public page.
- **API and events:** none.
- **UI:** the item page for a friend; states: no account.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-30900.
- **Acceptance:**
  - [ ] Public page shown.
  - [ ] No sign-up to read.
  - [ ] Sign-in only to buy.
  - [ ] No details shared.
  - [ ] Listing kept after signing up.
- **Test plan:** unit (no-account path), manual script (open a shared listing in a private window).
- **Sources:** our design.
- **Baseline:** no rule covers a friend who opens the link without an account at commit 37105ab.
- **Arabic and RTL:** Direction follows the page's own text.

### MKT-30903 A share that goes to the wrong person

- **Parent / sub-features:** child of MKT-30900, children MKT-30903.1 (the mistake), MKT-30903.2 (the publisher), MKT-30903.3 (limits)
- **What it does:** Sends only the listing's own public page, so a share to the wrong person reveals nothing of the reader's own, and never carries a private part.
- **Rules and edge cases:**
  - 1. A share to the wrong person shows only the listing's own public page, on the rule in MKT-30900.
  - 2. The app never carries a reader's own private part into a share, on the rule in MKT-30904.
  - 3. A reader who shares by mistake sees nothing of their own in the link, on the rule in MKT-30903.
  - 4. The app never gives a shared link access to the reader's own purchases, on the rule in MKT-30903.
  - 5. A publisher who sees the share sees the public page opened, on the rule in MKT-30900.
  - 6. The app never counts a share to the wrong person as a report, on the rule in MKT-30904.
  - 7. A reader who shares again sees the same public address, on the rule in MKT-30903.
- **Data:** the listing's own public page.
- **API and events:** none.
- **UI:** the item page; states: shared.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-30900.
- **Acceptance:**
  - [ ] Public page only.
  - [ ] Nothing private in the link.
  - [ ] No access to purchases.
  - [ ] Same address again.
  - [ ] Nothing marked as a report.
- **Test plan:** unit (wrong-person path), manual script (open a shared link signed out and check it shows nothing private).
- **Sources:** our design.
- **Baseline:** no rule covers a share that goes to the wrong person at commit 37105ab.
- **Arabic and RTL:** Direction follows the page's own text.

### MKT-30904 What a share never changes

- **Parent / sub-features:** child of MKT-30900, children MKT-30904.1 (the limits), MKT-30904.2 (the publisher), MKT-30904.3 (limits)
- **What it does:** Keeps a share a pointer to a public page, and never a change to the item, its price or anyone's own record.
- **Rules and edge cases:**
  - 1. A share never changes an item's own price, on the rule in MKT-25600.
  - 2. A share never changes an item's own licence, on the rule in MKT-27800.
  - 3. A share never changes a reader's own purchases, on the rule in MKT-30904.
  - 4. A share never changes the listing's own screenshots or words, on the rule in MKT-30904.
  - 5. A share never changes what a search finds about the item, on the rule in MKT-28900.
  - 6. A share never changes another publisher's own listing, on the rule in MKT-30904.
  - 7. A share never changes what the marketplace stores about a reader beyond the share, on the rule in MKT-30904.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page; states: any share.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-30900.
- **Acceptance:**
  - [ ] Price kept.
  - [ ] Licence kept.
  - [ ] Purchases kept.
  - [ ] Listing words kept.
  - [ ] Other listings kept.
- **Test plan:** unit (no stored change), manual script (share a listing and compare its own page).
- **Sources:** our design.
- **Baseline:** no rule covers what a share never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
