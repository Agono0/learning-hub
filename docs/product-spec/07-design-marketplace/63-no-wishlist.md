# 07.63 Design marketplace: there is no wishlist or save for later

Repo checked at commit 4ac509ef. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts` and the account screen. Everything below is our design unless a Sources line says otherwise. Download history is MKT-5600s and install states are MKT-5700s; this covers saving an item without installing it.

### MKT-6300 The decision

- **Parent / sub-features:** child of MKT-3603, children MKT-6300.1 (decision), MKT-6300.2 (page), MKT-6300.3 (limits)
- **What it does:** Keeps the marketplace free of a saved items list, since the only thing a reader can do with an item here is install it.
- **Rules and edge cases:**
  - 1. There is no wishlist, no save for later, no bookmark and no favourites list anywhere.
  - 2. An item page has no save action, and no row in a list has one.
  - 3. The app never saves an item because a reader viewed it or searched for it twice.
  - 4. The only record a reader has of an item is the download history, which starts at install (MKT-5600 rule 1).
  - 5. The help states that an item can be installed or found again by search, in one sentence.
  - 6. A test asserts no save action exists on a page or a row.
  - 7. A test asserts no implicit save from viewing.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page and lists.
- **Repo placement:** marketplace pages.
- **Dependencies:** MKT-3603.
- **Acceptance:**
  - [ ] No wishlist or save.
  - [ ] No implicit save.
  - [ ] History starts at install.
  - [ ] Find again by search, stated.
- **Test plan:** unit (no save route), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no statement of the decision.
- **Arabic and RTL:** The sentence is translated.

### MKT-6301 How a reader finds an item again

- **Parent / sub-features:** child of MKT-6300, children MKT-6301.1 (search), MKT-6301.2 (history), MKT-6301.3 (limits)
- **What it does:** Gives a reader a real way back to an item, since removing a wishlist without one would be a loss.
- **Rules and edge cases:**
  - 1. Search finds an item by name, by description or by author (MKT-5200), and the search field is on every marketplace screen.
  - 2. An item already installed appears in the download history and in the installed filter (MKT-5902).
  - 3. A link the reader saved outside the app opens the item page as long as the item is available.
  - 4. The app never offers a shortlist, a cart or a hold, since nothing here is bought in quantity.
  - 5. A reader is never told an item will be kept for them.
  - 6. A test asserts search reaches an item by all three fields and that history covers installed items.
  - 7. A test asserts no cart or shortlist exists.
- **Data:** search, history.
- **API and events:** none.
- **UI:** search, history, installed filter.
- **Repo placement:** marketplace pages.
- **Dependencies:** MKT-6300, MKT-5200.
- **Acceptance:**
  - [ ] Search on every screen.
  - [ ] History for installed items.
  - [ ] Saved links work while available.
  - [ ] No cart or shortlist.
- **Test plan:** integration (find by each field), unit (no cart route).
- **Sources:** our design.
- **Baseline:** `[ ]` no stated substitute.
- **Arabic and RTL:** Search normalises Arabic.

### MKT-6302 What a publisher is told about saves

- **Parent / sub-features:** child of MKT-6300, children MKT-6302.1 (no data), MKT-6302.2 (terms), MKT-6302.3 (limits)
- **What it does:** Keeps a publisher from expecting save counts, since there are none to give.
- **Rules and edge cases:**
  - 1. A publisher sees no save count, no view count and no interest figure of any kind.
  - 2. The publisher view states that the only figure is the install total (MKT-6103 rule 1).
  - 3. The publishing terms state that the app does not report interest, saves or views, in one line.
  - 4. No copy tells a publisher to watch saves or interest as a signal.
  - 5. A test asserts the publisher payload has no save or view field.
  - 6. A test asserts no string mentions watching interest.
  - 7. A test asserts the terms line exists.
- **Data:** publisher view.
- **API and events:** none.
- **UI:** the publisher view.
- **Repo placement:** publisher view.
- **Dependencies:** MKT-6300, MKT-6103.
- **Acceptance:**
  - [ ] No save or view count.
  - [ ] Install total is the only figure.
  - [ ] Terms say so.
  - [ ] No interest signal advice.
- **Test plan:** unit (payload), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no statement for publishers.
- **Arabic and RTL:** The line is translated.

### MKT-6303 A reader who wants to come back to a paid item

- **Parent / sub-features:** child of MKT-6300, children MKT-6303.1 (receipt), MKT-6303.2 (reinstall), MKT-6303.3 (limits)
- **What it does:** Handles the one case where a reader has a real stake in an item they have not installed, which is having paid for it.
- **Rules and edge cases:**
  - 1. A reader who bought an item has a receipt kept separately, which names the item and the amount.
  - 2. The receipt links to the item page while the item is available, so a reader can install it again.
  - 3. A receipt never becomes a saved items list, and a reader cannot add an item to it.
  - 4. A receipt is never deleted by clearing the download history (MKT-5601 rule 3).
  - 5. Where a paid item is withdrawn, the receipt stays and the item page shows the withdrawn state (MKT-5800).
  - 6. A test asserts the receipt survives a history clear and links to the item.
  - 7. A test asserts nothing can be added to the receipt list.
- **Data:** receipts.
- **API and events:** none.
- **UI:** the receipt list.
- **Repo placement:** account.
- **Dependencies:** MKT-6300.
- **Acceptance:**
  - [ ] Receipt kept separately.
  - [ ] Links to the item.
  - [ ] Not a saved list.
  - [ ] Survives a history clear.
- **Test plan:** unit (receipt lifecycle), integration (clear history).
- **Sources:** our design.
- **Baseline:** `[ ]` no receipt rule for reinstall.
- **Arabic and RTL:** Receipt amounts use locale digits.

### MKT-6304 What this decision does not promise

- **Parent / sub-features:** child of MKT-6300, children MKT-6304.1 (no future), MKT-6304.2 (wording), MKT-6304.3 (limits)
- **What it does:** Keeps a reader from waiting for a wishlist that this spec does not include.
- **Rules and edge cases:**
  - 1. No copy says a wishlist or save is coming, planned or available in another version.
  - 2. No copy calls the app a place to collect or curate items.
  - 3. No copy promises that an item will still be available when a reader comes back.
  - 4. No copy invites a reader to keep an item in mind.
  - 5. There is no share to self or send to myself action.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no coming soon, collect or curate string exists.
- **Data:** help text.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** strings.
- **Dependencies:** MKT-6300.
- **Acceptance:**
  - [ ] No coming soon.
  - [ ] No collect or curate claim.
  - [ ] No availability promise.
  - [ ] No send to self.
- **Test plan:** copy review, unit (string test).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** Not applicable.
