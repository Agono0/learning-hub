# 07.114 Design marketplace: the front page

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Search order is MKT-3000, saved items are MKT-8000 and categories are MKT-7100. Nothing in the repo builds a front page today.

### MKT-11400 What the front page holds

- **Parent / sub-features:** child of MKT-2000, children MKT-11400.1 (the parts), MKT-11400.2 (the order), MKT-11400.3 (limits)
- **What it does:** Gives a reader a plain way into the marketplace without a feed that keeps changing.
- **Rules and edge cases:**
  - 1. The front page holds the search field, the category list and one row of listings, and the app never adds a second row.
  - 2. The search field sits above everything else and the app never puts a listing above it.
  - 3. The row of listings follows the order in MKT-3000 and the app never reorders it for a reader.
  - 4. The app never shows a banner, a carousel or a moving row.
  - 5. The app never shows a featured listing and never takes money for a place on the page.
  - 6. The app never shows a listing the reader already installed in that row.
  - 7. The app never changes the page's parts from one visit to the next.
- **Data:** listings.
- **API and events:** none.
- **UI:** the marketplace front page.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-2000.
- **Acceptance:**
  - [ ] Three parts only.
  - [ ] Search first.
  - [ ] No carousel.
  - [ ] No featured place.
  - [ ] Installed designs left out.
- **Test plan:** visual check on a phone and a desktop, unit (row contents).
- **Sources:** our design.
- **Baseline:** `[ ]` no front page exists at commit 37105ab; `packages/core/src/online/index.ts` carries the community item shape only.
- **Arabic and RTL:** The page follows the device's direction.

### MKT-11401 The front page with no listings

- **Parent / sub-features:** child of MKT-11400, children MKT-11401.1 (the page), MKT-11401.2 (the words), MKT-11401.3 (limits)
- **What it does:** Keeps an empty marketplace from looking broken.
- **Rules and edge cases:**
  - 1. A marketplace with no listings shows the search field, the categories and one line saying there is nothing here yet.
  - 2. The app never shows an empty row and never shows a placeholder card.
  - 3. The line sits where the row would be and the app never puts it in a banner.
  - 4. The app never shows a spinner that does not end.
  - 5. A marketplace that cannot be reached shows one line saying so and the app never retries on its own.
  - 6. The app never shows an error code or an address on the page.
  - 7. The app never hides the search field when there is nothing to search.
- **Data:** listings.
- **API and events:** none.
- **UI:** the marketplace front page.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-11400.
- **Acceptance:**
  - [ ] Search and categories kept.
  - [ ] One line, app's words.
  - [ ] No placeholder card.
  - [ ] No endless spinner.
  - [ ] No error code.
- **Test plan:** visual check with an empty marketplace and with the network off.
- **Sources:** our design.
- **Baseline:** `[ ]` no front page exists at commit 37105ab.
- **Arabic and RTL:** The line is translated.

### MKT-11402 A row of listings on the front page

- **Parent / sub-features:** child of MKT-11400, children MKT-11402.1 (the card), MKT-11402.2 (a long name), MKT-11402.3 (limits)
- **What it does:** Keeps each card readable and the same size as its neighbours.
- **Rules and edge cases:**
  - 1. A card shows the design's name, its publisher's name and its own screenshot or the app's own mark where there is none.
  - 2. A name longer than the card is cut with a mark and the app never wraps it to a second line.
  - 3. Every card in the row has the same height and the app never lets one grow to fit a name.
  - 4. A card opens the listing and the app never opens an install from the front page.
  - 5. The app never shows a price on a card, since no design is sold.
  - 6. A card never carries a badge, a star or a count.
  - 7. The row scrolls sideways on a phone and the app never wraps it to a second row.
- **Data:** listings.
- **API and events:** none.
- **UI:** the marketplace front page.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-11400.
- **Acceptance:**
  - [ ] Three facts on a card.
  - [ ] Long name cut.
  - [ ] Equal heights.
  - [ ] Opens the listing only.
  - [ ] No badges.
- **Test plan:** visual check with a long name and a listing with no screenshot.
- **Sources:** our design.
- **Baseline:** `[ ]` no front page exists at commit 37105ab.
- **Arabic and RTL:** The row starts at the device's own edge.

### MKT-11403 A category chosen from the front page

- **Parent / sub-features:** child of MKT-11400, children MKT-11403.1 (the list), MKT-11403.2 (the result), MKT-11403.3 (limits)
- **What it does:** Opens a category's listings in the order search uses, without a second kind of page.
- **Rules and edge cases:**
  - 1. Choosing a category shows that category's listings in the order in MKT-3000.
  - 2. The category list stays on screen while its listings show, and the app never hides it behind a menu.
  - 3. The app never shows a category with no listings and never shows a count beside one.
  - 4. A category with no listings in it shows the empty line from MKT-11401.
  - 5. The app never remembers the last category a user chose.
  - 6. Choosing a category never changes the front page's own row.
  - 7. The app never sorts categories by how many listings they hold.
- **Data:** listings.
- **API and events:** none.
- **UI:** the marketplace front page.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-11400.
- **Acceptance:**
  - [ ] Search order used.
  - [ ] List stays visible.
  - [ ] No empty category.
  - [ ] Empty line used.
  - [ ] Nothing remembered.
- **Test plan:** unit (category result order), visual check on a phone.
- **Sources:** our design.
- **Baseline:** `[ ]` no front page exists at commit 37105ab.
- **Arabic and RTL:** Category names follow the device's language.

### MKT-11404 What the front page never does

- **Parent / sub-features:** child of MKT-11400, children MKT-11404.1 (no tracking), MKT-11404.2 (no accounts), MKT-11404.3 (limits)
- **What it does:** Keeps the front page free of anything that watches the reader or asks who they are.
- **Rules and edge cases:**
  - 1. The app never counts a front page visit and never reports one.
  - 2. The app never changes the row from what a reader looked at before.
  - 3. The app never asks a reader to sign in to see the front page.
  - 4. The app never shows a listing from a reader's own installed designs as a suggestion.
  - 5. The app never shows a notice about a new design and never sends one.
  - 6. The app never loads a picture from another site on the front page.
  - 7. The help states in one sentence that the front page shows the same listings to everyone.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-11400.
- **Acceptance:**
  - [ ] No visit counts.
  - [ ] Row not personalised.
  - [ ] No sign in.
  - [ ] No notice.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no request leaves the device on a visit.
- **Sources:** our design.
- **Baseline:** `[ ]` no front page exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
