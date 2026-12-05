# 07.191 Design marketplace: an item that replaces the reader's accent colour

**Status:** reachable - `packages/core/src/design-tokens/index.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The app's colours come from `packages/core/src/design-tokens/index.ts`, and an installed item's own colours are loaded by `packages/core/src/plugin-loader.ts`.

### MKT-19100 An item that replaces the reader's accent colour

- **Parent / sub-features:** child of MKT-14400, children MKT-19100.1 (the colour), MKT-19100.2 (the reader), MKT-19100.3 (limits)
- **What it does:** Tells a reader, before they install, that an item will change their accent colour, and never changes it without the reader choosing to.
- **Rules and edge cases:**
  - 1. An item that sets an accent colour says so on its page, and the app never changes the reader's accent before they install.
  - 2. Installing such an item changes the accent only after the reader confirms on the item page, and the app never applies it as part of the install alone.
  - 3. An item that sets no accent leaves the reader's own accent alone, and the app never resets it to a default.
  - 4. The app keeps the reader's own accent as it was, so taking the item out puts it back, on the rule in MKT-14400.
  - 5. The item's page shows the colour it will set and the app never describes it in words alone.
  - 6. The app never shows the change as a design improvement or a recommendation.
  - 7. A reader who declines the change still gets the item and the app keeps their accent.
- **Data:** the accent colour an item sets, and the reader's own accent.
- **API and events:** none.
- **UI:** the item page and the accent setting; states: item sets an accent, item sets none.
- **Repo placement:** `packages/core/src/design-tokens/index.ts` for the accent token; `packages/core/src/plugin-loader.ts` for the item's colours.
- **Dependencies:** MKT-14400.
- **Acceptance:**
  - [ ] Stated on the page.
  - [ ] Confirmed before it applies.
  - [ ] Own accent kept.
  - [ ] Swatch shown.
  - [ ] Decline still installs.
- **Test plan:** unit (accent applied after confirm), manual script (install an item that sets an accent and decline the change).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/design-tokens/index.ts` holds the accent token at commit 37105ab and no rule covers an item that sets it.
- **Arabic and RTL:** The swatch sits on the reading side and the colour name follows the reader's language.

### MKT-19101 An item whose colours clash with the reader's theme

- **Parent / sub-features:** child of MKT-19100, children MKT-19101.1 (the clash), MKT-19101.2 (the reader), MKT-19101.3 (limits)
- **What it does:** Shows what an item's colours will look like against the theme the reader uses now, without changing the theme.
- **Rules and edge cases:**
  - 1. The item page draws the item's own colours on the reader's current theme and the app never switches the theme to preview it.
  - 2. Where an item's text colour would fall below the app's own contrast floor on that theme, the page says so in one line, on the rule in MKT-1300.
  - 3. The app never refuses the install for a clash and never hides the item.
  - 4. The preview uses the reader's own theme and the app never shows a preview drawn on the publisher's theme.
  - 5. A reader on a theme the app no longer ships sees the preview on the default theme and the app says which theme it used.
  - 6. The app never changes the item's own colours to make them fit.
  - 7. A reader who changes their theme sees the preview redrawn and the app never keeps the old preview on screen.
- **Data:** none kept.
- **API and events:** none.
- **UI:** the item page's preview; states: fits, clashes.
- **Repo placement:** `packages/core/src/design-tokens/index.ts` for the theme tokens; `apps/web/app/globals.css` for the theme variables.
- **Dependencies:** MKT-19100, MKT-1300.
- **Acceptance:**
  - [ ] Preview on the reader's theme.
  - [ ] Clash stated once.
  - [ ] Install allowed.
  - [ ] Item colours unchanged.
  - [ ] Redrawn on a theme change.
- **Test plan:** unit (contrast check against a theme), manual script (open an item page on two themes).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/app/globals.css` holds the theme variables at commit 37105ab and no rule covers a preview of an item's colours.
- **Arabic and RTL:** The preview keeps the reader's own direction and does not mirror the item's layout.

### MKT-19102 A reader who wants their own accent back

- **Parent / sub-features:** child of MKT-19100, children MKT-19102.1 (the reset), MKT-19102.2 (the item), MKT-19102.3 (limits)
- **What it does:** Puts the reader's own accent colour back while an item that sets one stays installed.
- **Rules and edge cases:**
  - 1. The reader sets their own accent while an item that sets one is installed and the app keeps the reader's choice.
  - 2. The app never takes the item out to restore the reader's accent.
  - 3. The reader's choice holds across sessions and the app never lets the item's colour return on the next launch.
  - 4. The reader can hand the accent back to the item in one step, and the app remembers that choice too.
  - 5. Two items that set an accent never both apply, and the app uses the reader's own choice where they made one.
  - 6. The app never asks the reader again after they set their own accent.
  - 7. A reader who sets their own accent keeps it after the item updates, on the rule in MKT-7400.
- **Data:** the reader's own accent and whether they handed it to an item.
- **API and events:** none.
- **UI:** the accent setting; states: own colour, item's colour.
- **Repo placement:** `packages/core/src/design-tokens/index.ts` for the accent token; the accent setting in the app's own settings surface.
- **Dependencies:** MKT-19100.
- **Acceptance:**
  - [ ] Own accent wins.
  - [ ] Item stays installed.
  - [ ] Choice kept.
  - [ ] Hand back works.
  - [ ] No repeat ask.
- **Test plan:** unit (reader choice over item colour), manual script (set an own accent, restart, check it holds).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a reader overriding an item's accent at commit 37105ab; the accent token is in `packages/core/src/design-tokens/index.ts`.
- **Arabic and RTL:** Direction independent.

### MKT-19103 An item that sets a colour the reader cannot change

- **Parent / sub-features:** child of MKT-19100, children MKT-19103.1 (the colour), MKT-19103.2 (the reader), MKT-19103.3 (limits)
- **What it does:** Keeps an item from locking a colour the reader can otherwise change, and says so before the install.
- **Rules and edge cases:**
  - 1. An item that sets a colour the reader can change says so on its page and the app never hides that from the reader.
  - 2. The app never lets an item remove the reader's own control over the accent.
  - 3. A colour an item fixes inside its own surfaces stays inside them and the app never spreads it to the app's own chrome.
  - 4. The reader can always reach the accent setting while such an item is installed.
  - 5. The app never shows the reader a control that does nothing because an item fixed the colour.
  - 6. Taking the item out restores every colour the reader had, on the rule in MKT-19100.
  - 7. The app never marks the item as unsafe for setting a colour and never blocks it.
- **Data:** the colours an item fixes.
- **API and events:** none.
- **UI:** the item page and the accent setting; states: colour fixed inside the item, colour free.
- **Repo placement:** `packages/core/src/plugin-loader.ts` for an item's own surfaces; `packages/core/src/design-tokens/index.ts` for the accent token.
- **Dependencies:** MKT-19100.
- **Acceptance:**
  - [ ] Stated on the page.
  - [ ] Reader keeps control.
  - [ ] Colour stays inside the item.
  - [ ] Setting reachable.
  - [ ] Restored on removal.
- **Test plan:** unit (colour scope), manual script (install such an item and open the accent setting).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers an item fixing a colour at commit 37105ab; the item loader is `packages/core/src/plugin-loader.ts`.
- **Arabic and RTL:** Direction independent.

### MKT-19104 Two items that set the same colour

- **Parent / sub-features:** child of MKT-19100, children MKT-19104.1 (the two items), MKT-19104.2 (the reader), MKT-19104.3 (limits)
- **What it does:** Keeps two installed items that set the same accent from fighting over it, and leaves the reader's own colour in charge.
- **Rules and edge cases:**
  - 1. Two items that set the same accent leave the reader's own accent in place and the app never lets either take it.
  - 2. The app names neither item as the one in charge and never shows the reader a tie to settle.
  - 3. Taking one of the two out changes nothing about the accent, on the rule in MKT-19102.
  - 4. The app never applies an item's accent because it was installed later.
  - 5. A reader who hands the accent to one item keeps it when the other updates, on the rule in MKT-7400.
  - 6. The app never merges two items' colours into a third colour.
  - 7. Both items stay installed and the app never asks the reader to remove one.
- **Data:** which items set an accent, and the reader's own choice.
- **API and events:** none.
- **UI:** the accent setting; states: reader's colour, one item's colour.
- **Repo placement:** `packages/core/src/design-tokens/index.ts` for the accent token; `packages/core/src/plugin-loader.ts` for the items.
- **Dependencies:** MKT-19100, MKT-19102.
- **Acceptance:**
  - [ ] Reader's colour kept.
  - [ ] No tie shown.
  - [ ] Removal changes nothing.
  - [ ] No merge.
  - [ ] Both stay installed.
- **Test plan:** unit (two items with one accent), manual script (install two such items and check the accent).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers two items setting one accent at commit 37105ab.
- **Arabic and RTL:** Direction independent.
