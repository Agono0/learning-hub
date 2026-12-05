# 07.183 Design marketplace: a listing whose description holds a link out

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A design that looks like another is MKT-10500 and sharing a link to an item is MKT-8600. Descriptions are declared in `packages/core/src/plugin.ts`.

### MKT-18300 A listing whose description holds a link out

- **Parent / sub-features:** child of MKT-10500, children MKT-18300.1 (the link), MKT-18300.2 (the reader), MKT-18300.3 (limits)
- **What it does:** Keeps a link in a description from opening a page the app did not check.
- **Rules and edge cases:**
  - 1. A link in a listing's description shows as text and the app never makes it open on a press without the reader's own choice.
  - 2. The app shows the link's own address before the reader opens it.
  - 3. The app never opens a link in the reader's own browser on its own.
  - 4. The app never shortens or hides the address a link points to.
  - 5. The app keeps the description's own words as the publisher wrote them.
  - 6. The app never shows a line about a link.
  - 7. A description with no link shows no link mark and the app never adds one.
- **Data:** the description's own text.
- **API and events:** none.
- **UI:** the item page; states: link in the description.
- **Repo placement:** `packages/core/src/plugin.ts`.
- **Dependencies:** MKT-10500, MKT-8600.
- **Acceptance:**
  - [ ] Link shown as text.
  - [ ] Address shown before opening.
  - [ ] No automatic open.
  - [ ] Description words kept.
  - [ ] No link mark without a link.
- **Test plan:** unit (link in a description), manual script (open a listing whose description holds a link).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` declares an item's description at commit 37105ab and no rule covers a link inside it.
- **Arabic and RTL:** The address keeps its own direction inside the description.

### MKT-18301 A description whose link points at another listing

- **Parent / sub-features:** child of MKT-18300, children MKT-18301.1 (the link), MKT-18301.2 (the listing), MKT-18301.3 (limits)
- **What it does:** Keeps one listing's description from standing in for another listing's page.
- **Rules and edge cases:**
  - 1. A link in a description that points at another listing opens that listing's own page and the app never shows its price in place of the first one's.
  - 2. The app keeps each listing's own price and licence line, on the rule in MKT-9100.
  - 3. The app never counts the press as an install of either listing.
  - 4. The app never shows a line about a link between listings.
  - 5. The app keeps the reader's own place in the first listing when they come back.
  - 6. The app never blocks a description for naming another listing.
  - 7. A link to a listing that was withdrawn shows the line from MKT-5800.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page; states: link to another listing.
- **Repo placement:** `packages/core/src/plugin.ts`.
- **Dependencies:** MKT-18300, MKT-9100, MKT-5800.
- **Acceptance:**
  - [ ] Opens the named listing.
  - [ ] Prices kept apart.
  - [ ] No install counted.
  - [ ] Place kept on return.
  - [ ] Withdrawn listing shows its line.
- **Test plan:** unit (link between listings), manual script (open a listing that links to another).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a link from one listing to another at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-18302 A description whose link asks for a payment

- **Parent / sub-features:** child of MKT-18300, children MKT-18302.1 (the ask), MKT-18302.2 (the reader), MKT-18302.3 (limits)
- **What it does:** Keeps a listing from sending a reader to a payment the app does not know.
- **Rules and edge cases:**
  - 1. A link in a description that asks for a payment opens only after the reader chooses it and the app never states that the payment is safe.
  - 2. The app never takes a payment from a link in a description, on the rule in MKT-17404.
  - 3. The app never shows a price from the linked page in the listing's own price.
  - 4. The app never hides the fact that the reader is leaving the app.
  - 5. The app keeps the listing's own price and licence line as the publisher set them.
  - 6. The app never shows a line about a payment.
  - 7. A reader who comes back finds the listing where they left it.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page; states: link out.
- **Repo placement:** `packages/core/src/plugin.ts`.
- **Dependencies:** MKT-18300, MKT-17404.
- **Acceptance:**
  - [ ] Opens only by the reader.
  - [ ] No payment taken.
  - [ ] Price not mixed.
  - [ ] Leaving the app is clear.
  - [ ] Listing place kept.
- **Test plan:** unit (link out), manual script (open a listing whose description links to a payment page).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a link that asks for a payment at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-18303 A description with a link a reader cannot open

- **Parent / sub-features:** child of MKT-18300, children MKT-18303.1 (the address), MKT-18303.2 (the reader), MKT-18303.3 (limits)
- **What it does:** Keeps a dead link from taking the description down with it.
- **Rules and edge cases:**
  - 1. A link whose address does not resolve shows its own address as plain text and the app never shows a broken control.
  - 2. The app keeps the description's other words readable.
  - 3. The app never fetches the address to check it on the page's own load.
  - 4. The app never shows a line about a dead link.
  - 5. The app keeps the listing installable.
  - 6. The app never replaces a dead link with another address.
  - 7. A reader who presses a dead link stays on the listing.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page; states: dead link.
- **Repo placement:** `packages/core/src/plugin.ts`.
- **Dependencies:** MKT-18300.
- **Acceptance:**
  - [ ] Address shown as text.
  - [ ] Other words readable.
  - [ ] No check on load.
  - [ ] Still installable.
  - [ ] Reader stays on the listing.
- **Test plan:** unit (dead link), manual script (open a listing with a dead link in its description).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a dead link in a description at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-18304 What a link in a description never does

- **Parent / sub-features:** child of MKT-18300, children MKT-18304.1 (no auto open), MKT-18304.2 (no report), MKT-18304.3 (limits)
- **What it does:** Keeps a link from opening on its own, tracking a reader or standing in for the listing's own fields.
- **Rules and edge cases:**
  - 1. A link in a description never opens without the reader's own choice.
  - 2. The app never loads a linked page's own pictures into the listing.
  - 3. The app never reports which links a reader pressed.
  - 4. The app never lets a link's own address stand in for the listing's price or licence line, on the rule in MKT-9100.
  - 5. The app never hides a link inside a picture.
  - 6. The app never adds a link the publisher did not write.
  - 7. The help states in one sentence that a link in a description opens only when a reader chooses it.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** MKT-18300, MKT-9100.
- **Acceptance:**
  - [ ] No auto open.
  - [ ] No pictures loaded.
  - [ ] Nothing reported.
  - [ ] No hidden link.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (open a listing with a link and read the help).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a link in a description may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
