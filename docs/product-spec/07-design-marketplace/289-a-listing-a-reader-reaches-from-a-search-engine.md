# 07.289 Design marketplace: a listing a reader reaches from a search engine

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A shared link that still works after a rename is MKT-19400, a listing written in another language is MKT-9200, and listing records live in `packages/db/src/repos/canvas.ts`.

### MKT-28900 A listing a reader reaches from a search engine

- **Parent / sub-features:** child of MKT-19400, children MKT-28900.1 (the arrival), MKT-28900.2 (the reader), MKT-28900.3 (limits)
- **What it does:** Opens a listing for a reader who arrives from outside the marketplace, and never shows them a sign in wall first.
- **Rules and edge cases:**
  - 1. A listing opens for a reader who arrives from outside, on the rule in MKT-19400.
  - 2. The app never puts a sign in wall before the listing, on the rule in MKT-28904.
  - 3. A reader who arrives sees the item's own name, price and publisher, on the rule in MKT-28900.
  - 4. The app never shows a listing that was withdrawn to a reader arriving from outside, on the rule in MKT-28904.
  - 5. A reader who arrives on a phone sees the same listing as on a wide screen, on the rule in MKT-28902.
  - 6. The app never counts an arrival from outside as a marketplace search, on the rule in MKT-28904.
  - 7. A reader who buys after arriving sees the same price they were shown, on the rule in MKT-28900.
- **Data:** the listing and its own state.
- **API and events:** none.
- **UI:** the item page; states: arrived from outside.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the listing's own records.
- **Dependencies:** MKT-19400.
- **Acceptance:**
  - [ ] Opens without signing in.
  - [ ] Name, price, publisher shown.
  - [ ] Withdrawn ones not shown.
  - [ ] Same on a phone.
  - [ ] Price kept through buying.
- **Test plan:** unit (arrival path), manual script (open a listing link signed out on a phone).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the listing's own records at commit 37105ab and no rule covers arriving from a search engine.
- **Arabic and RTL:** The item's own name reads in its own direction, and the price in the reader's.

### MKT-28901 A listing whose own address changed after a rename

- **Parent / sub-features:** child of MKT-28900, children MKT-28901.1 (the old address), MKT-28901.2 (the reader), MKT-28901.3 (limits)
- **What it does:** Sends a reader who arrives on an old address to the listing under its new one, and never shows them a missing page.
- **Rules and edge cases:**
  - 1. An old address sends the reader to the listing under its new name, on the rule in MKT-19400.
  - 2. The app never shows a missing page for a listing that was only renamed, on the rule in MKT-28904.
  - 3. A reader who arrives on an old address sees the listing at once, on the rule in MKT-28901.
  - 4. The app never keeps two addresses alive for one listing, on the rule in MKT-28901.
  - 5. A reader who bookmarks the new address sees it work later, on the rule in MKT-19400.
  - 6. The app never counts a redirect as a second listing view, on the rule in MKT-28904.
  - 7. A reader who arrives on the address of a withdrawn listing sees it gone with one line, on the rule in MKT-5800.
- **Data:** the listing and its own address.
- **API and events:** none.
- **UI:** the item page; states: old address.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the listing's own records.
- **Dependencies:** MKT-28900.
- **Acceptance:**
  - [ ] Old address reaches the listing.
  - [ ] No missing page.
  - [ ] One address at a time.
  - [ ] New address works later.
  - [ ] Withdrawn ones state it.
- **Test plan:** unit (rename path), manual script (rename a listing and open its old address).
- **Sources:** our design.
- **Baseline:** no rule covers a listing whose own address changed after a rename at commit 37105ab.
- **Arabic and RTL:** Direction follows the item's own name.

### MKT-28902 A listing a reader arrives at on a slow connection

- **Parent / sub-features:** child of MKT-28900, children MKT-28902.1 (the slow arrival), MKT-28902.2 (the reader), MKT-28902.3 (limits)
- **What it does:** Shows a listing's own words and price before its pictures, and never leaves a reader from outside looking at a blank page.
- **Rules and edge cases:**
  - 1. A listing shows its own name, price and words before its pictures, on the rule in MKT-28900.
  - 2. The app never leaves a reader from outside on a blank page, on the rule in MKT-28904.
  - 3. A reader on a slow connection sees where the screenshots will sit, on the rule in MKT-28902.
  - 4. The app never loads every screenshot for a reader who only reads the price, on the rule in MKT-28902.
  - 5. A reader whose connection speeds up sees the screenshots fill in, on the rule in MKT-28900.
  - 6. The app never counts a half loaded listing as a view, on the rule in MKT-28904.
  - 7. A reader who buys on a slow connection sees the same price as on a fast one, on the rule in MKT-28900.
- **Data:** the listing and its own pictures.
- **API and events:** none.
- **UI:** the item page; states: slow connection.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the listing's own records.
- **Dependencies:** MKT-28900.
- **Acceptance:**
  - [ ] Words and price first.
  - [ ] No blank page.
  - [ ] Screenshot places shown.
  - [ ] Not every screenshot loaded.
  - [ ] Same price either way.
- **Test plan:** unit (slow path), manual script (open a listing on a throttled connection).
- **Sources:** our design.
- **Baseline:** no rule covers arriving at a listing on a slow connection at commit 37105ab.
- **Arabic and RTL:** Direction follows the item's own name.

### MKT-28903 A reader who arrives from outside and buys

- **Parent / sub-features:** child of MKT-28900, children MKT-28903.1 (the buy), MKT-28903.2 (the reader), MKT-28903.3 (limits)
- **What it does:** Lets a reader from outside buy the item after signing in, and never loses the listing they were reading.
- **Rules and edge cases:**
  - 1. A reader who signs in to buy comes back to the listing they were reading, on the rule in MKT-28900.
  - 2. The app never drops a reader on a home page after signing in, on the rule in MKT-28904.
  - 3. A reader who buys sees the price they were shown, on the rule in MKT-28903.
  - 4. The app never adds a step the reader did not see, on the rule in MKT-28903.
  - 5. A reader whose purchase fails sees the listing with one plain line, on the rule in MKT-26600.
  - 6. The app never counts a sign in to buy as a new account, on the rule in MKT-28904.
  - 7. A reader who buys sees the item's own files as any other buyer, on the rule in MKT-16200.
- **Data:** the listing and the reader's own licence.
- **API and events:** none.
- **UI:** the item page; states: signed in to buy.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the listing's own records.
- **Dependencies:** MKT-28900.
- **Acceptance:**
  - [ ] Back to the listing.
  - [ ] Not the home page.
  - [ ] Price as shown.
  - [ ] No surprise steps.
  - [ ] Licence as any other.
- **Test plan:** unit (buy path), manual script (open a listing signed out, sign in, and buy).
- **Sources:** our design.
- **Baseline:** no rule covers a reader who arrives from outside and buys at commit 37105ab.
- **Arabic and RTL:** Direction follows the reader's own text.

### MKT-28904 What an arrival from outside never changes

- **Parent / sub-features:** child of MKT-28900, children MKT-28904.1 (the limits), MKT-28904.2 (the reader), MKT-28904.3 (limits)
- **What it does:** Keeps an arrival a way of reaching a listing, and never a change to the listing or to how it ranks inside the marketplace.
- **Rules and edge cases:**
  - 1. An arrival never changes the listing's own price, on the rule in MKT-6000.
  - 2. An arrival never changes the listing's own screenshots or words, on the rule in MKT-28904.
  - 3. An arrival never changes how the listing ranks in a marketplace search, on the rule in MKT-28904.
  - 4. An arrival never changes the item's own install count, on the rule in MKT-13200.
  - 5. An arrival never changes the publisher's own account, on the rule in MKT-28904.
  - 6. An arrival never changes a reader's own licence, on the rule in MKT-16200.
  - 7. An arrival never changes what a search engine sees of the listing, on the rule in MKT-28904.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page; states: any arrival.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the listing's own records.
- **Dependencies:** MKT-28900.
- **Acceptance:**
  - [ ] Price kept.
  - [ ] Listing text kept.
  - [ ] Rank kept.
  - [ ] Counts kept.
  - [ ] Licences kept.
- **Test plan:** unit (no stored change), manual script (arrive from outside and compare the listing).
- **Sources:** our design.
- **Baseline:** no rule covers what an arrival from outside never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
