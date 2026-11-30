# 07.124 Design marketplace: the marketplace on a tablet

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The marketplace on a phone is MKT-8200, a listing's page is MKT-2000 and search order is MKT-3000. The app's own styles are `apps/web/app/globals.css`.

### MKT-12400 A listing on a wider screen

- **Parent / sub-features:** child of MKT-2000, children MKT-12400.1 (the layout), MKT-12400.2 (the text), MKT-12400.3 (limits)
- **What it does:** Uses a wider screen for the listing's screenshots without stretching its words across it.
- **Rules and edge cases:**
  - 1. A listing on a wide screen puts its screenshots beside its words and the app never stretches the words across the whole width.
  - 2. The install action stays where it is and the app never moves it below the screenshots.
  - 3. The app never shows a second column of listings on a listing's own page.
  - 4. A description keeps a readable line length, on the rule in MKT-12100.
  - 5. The app never enlarges a screenshot past its own pixels.
  - 6. A narrow window falls back to the phone layout, on the rule in MKT-8200.
  - 7. The app never changes a listing's own words for a wide screen.
- **Data:** listings.
- **API and events:** none.
- **UI:** the listing page.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-2000.
- **Acceptance:**
  - [ ] Screenshots beside the words.
  - [ ] Install action stays put.
  - [ ] No second column.
  - [ ] Readable line length.
  - [ ] Narrow window falls back.
- **Test plan:** visual check at three widths.
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/app/globals.css` carries the app's layout styles at commit 37105ab and nothing sets a listing's wide layout.
- **Arabic and RTL:** The layout follows the page's direction.

### MKT-12401 Search results on a wide screen

- **Parent / sub-features:** child of MKT-12400, children MKT-12401.1 (the rows), MKT-12401.2 (the order), MKT-12401.3 (limits)
- **What it does:** Keeps a wide screen's results in the same order as a narrow one.
- **Rules and edge cases:**
  - 1. Search results keep the order in MKT-3000 at every width and the app never reorders them for a wide screen.
  - 2. The app never shows more results on a wide screen and never shows fewer.
  - 3. A row shows the design's name and its publisher at every width.
  - 4. The app never adds a screenshot to a row on a wide screen.
  - 5. The app never puts results in a grid of tiles.
  - 6. A very wide screen keeps the results' own width and the app never stretches a row.
  - 7. The app never shows a count of results, on the rule in MKT-3000.
- **Data:** listings.
- **API and events:** none.
- **UI:** search.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-12400.
- **Acceptance:**
  - [ ] Same order at every width.
  - [ ] Same results.
  - [ ] Two facts per row.
  - [ ] No tiles.
  - [ ] No count.
- **Test plan:** unit (result order at two widths), visual check.
- **Sources:** our design.
- **Baseline:** `[ ]` no search over listings exists at commit 37105ab.
- **Arabic and RTL:** Rows follow the device's direction.

### MKT-12402 A tablet held sideways

- **Parent / sub-features:** child of MKT-12400, children MKT-12402.1 (the turn), MKT-12402.2 (the place), MKT-12402.3 (limits)
- **What it does:** Keeps a user's place when the device is turned.
- **Rules and edge cases:**
  - 1. Turning the device keeps the listing open and the app never reloads it.
  - 2. The user's scroll place is kept and the app never jumps to the top.
  - 3. A screenshot being looked at stays the same screenshot after the turn.
  - 4. The app never shows a turn hint and never asks the user to rotate.
  - 5. A listing that fails to fit either way still shows its words and its install action.
  - 6. The app never keeps a layout choice for the device.
  - 7. The app never counts turns.
- **Data:** listings.
- **API and events:** none.
- **UI:** the listing page.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-12400.
- **Acceptance:**
  - [ ] Listing stays open.
  - [ ] Scroll place kept.
  - [ ] Same screenshot.
  - [ ] No hint.
  - [ ] No layout choice kept.
- **Test plan:** device check with a turn mid read.
- **Sources:** our design.
- **Baseline:** `[ ]` no rotation rule exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-12403 The marketplace's front page on a wide screen

- **Parent / sub-features:** child of MKT-12400, children MKT-12403.1 (the parts), MKT-12403.2 (the row), MKT-12403.3 (limits)
- **What it does:** Keeps the front page's three parts on a wide screen without adding a fourth.
- **Rules and edge cases:**
  - 1. The front page keeps its search field, its categories and one row of listings, on the rule in MKT-11400.
  - 2. The row shows more cards on a wide screen and the app never wraps it to a second row.
  - 3. The app never adds a featured area on a wide screen.
  - 4. The categories sit beside the row on a wide screen and the app never hides them behind a menu.
  - 5. A card keeps its own size and the app never stretches one to fill the width.
  - 6. The app never shows a banner on a wide screen that it does not show on a phone.
  - 7. The app never changes the front page's own order for a width.
- **Data:** listings.
- **API and events:** none.
- **UI:** the marketplace front page.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-12400.
- **Acceptance:**
  - [ ] Three parts kept.
  - [ ] One row.
  - [ ] No featured area.
  - [ ] Categories visible.
  - [ ] Card size kept.
- **Test plan:** visual check on a wide screen.
- **Sources:** our design.
- **Baseline:** `[ ]` no front page exists at commit 37105ab.
- **Arabic and RTL:** The page follows the device's direction.

### MKT-12404 What a wide screen never changes

- **Parent / sub-features:** child of MKT-12400, children MKT-12404.1 (no content), MKT-12404.2 (no counts), MKT-12404.3 (limits)
- **What it does:** Keeps a screen's width out of what the marketplace says and does.
- **Rules and edge cases:**
  - 1. A wide screen never changes a listing's words, its publisher or its install action.
  - 2. The app never shows a design on a wide screen that it hides on a phone.
  - 3. The app never counts which width a user used.
  - 4. The app never keeps a layout choice with a user's own settings.
  - 5. The app never sends a screen's width with a listing request.
  - 6. The app never loads a larger screenshot for a wide screen and never loads a second one.
  - 7. The help states in one sentence that the marketplace fits the screen it is shown on.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-12400.
- **Acceptance:**
  - [ ] Content unchanged.
  - [ ] Same designs at any width.
  - [ ] No counts.
  - [ ] Width never sent.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check the request payload.
- **Sources:** our design.
- **Baseline:** `[ ]` no width value is sent with a listing request at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
