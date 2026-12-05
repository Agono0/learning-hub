# 07.186 Design marketplace: a listing whose licence line changed

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The licence line on an item is MKT-9100 and declaring what an item needs is MKT-2500. Licence fields are declared in `packages/core/src/plugin.ts`.

### MKT-18600 A listing whose licence line changed

- **Parent / sub-features:** child of MKT-9100, children MKT-18600.1 (the line), MKT-18600.2 (the reader), MKT-18600.3 (limits)
- **What it does:** Keeps a licence line as the publisher set it and never states terms the item does not carry.
- **Rules and edge cases:**
  - 1. A changed licence line shows as the publisher set it and the app never keeps the earlier line beside it.
  - 2. The app never writes a licence line of its own for an item, on the rule in MKT-9100.
  - 3. The app keeps an installed item working under the terms it was installed with and the app never changes them.
  - 4. The app never shows a line saying terms changed.
  - 5. The app keeps the item's own page readable with its new line.
  - 6. The app never blocks an update for a changed line.
  - 7. A reader who installed the item before the change sees the new line on the page and no change to their own use.
- **Data:** the item's own licence fields.
- **API and events:** none.
- **UI:** the item page; states: line changed.
- **Repo placement:** `packages/core/src/plugin.ts`.
- **Dependencies:** MKT-9100, MKT-2500.
- **Acceptance:**
  - [ ] New line shown.
  - [ ] No earlier line beside it.
  - [ ] Installed item keeps its terms.
  - [ ] No change line.
  - [ ] Updates allowed.
- **Test plan:** unit (licence line read), manual script (change a listing's licence line and open it).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` declares an item's licence at commit 37105ab and no rule covers a changed licence line.
- **Arabic and RTL:** The line follows the page's own direction.

### MKT-18601 A licence line that says nothing

- **Parent / sub-features:** child of MKT-18600, children MKT-18601.1 (the blank), MKT-18601.2 (the item), MKT-18601.3 (limits)
- **What it does:** Keeps a listing honest when its publisher sets no licence line.
- **Rules and edge cases:**
  - 1. An item with no licence line shows no line and the app never writes one for it.
  - 2. The app never treats a blank line as a licence the app chose.
  - 3. The app keeps the item's own needs readable, on the rule in MKT-2500.
  - 4. The app never shows a line about a missing licence.
  - 5. The app keeps the listing installable where it can be installed.
  - 6. The app never shows another item's licence line in its place.
  - 7. A publisher who sets a line later shows it on the page on the next load.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page; states: no licence line.
- **Repo placement:** `packages/core/src/plugin.ts`.
- **Dependencies:** MKT-18600, MKT-2500.
- **Acceptance:**
  - [ ] No line shown.
  - [ ] No invented terms.
  - [ ] Needs still readable.
  - [ ] Still installable.
  - [ ] Later line appears.
- **Test plan:** unit (blank licence), manual script (open an item with no licence line).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers an item with no licence line at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-18602 A licence line a reader copies

- **Parent / sub-features:** child of MKT-18600, children MKT-18602.1 (the copy), MKT-18602.2 (the line), MKT-18602.3 (limits)
- **What it does:** Keeps a copied licence line whole and attached to its own item.
- **Rules and edge cases:**
  - 1. A reader who copies a licence line gets its own words and the item's own name beside them.
  - 2. The app never shortens a line in a copy.
  - 3. The app keeps the line's own language, on the rule in MKT-12400.
  - 4. The app never copies a licence line with another item's name.
  - 5. The app never shows a line about a copy.
  - 6. The app keeps a copied line's own numbers as the publisher wrote them.
  - 7. A reader who copies a line from a withdrawn item gets the line and the item's own name.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page; states: line copied.
- **Repo placement:** `packages/core/src/plugin.ts`.
- **Dependencies:** MKT-18600, MKT-12400.
- **Acceptance:**
  - [ ] Words whole.
  - [ ] Item name beside them.
  - [ ] Language kept.
  - [ ] No other item's name.
  - [ ] Numbers kept.
- **Test plan:** unit (copy a licence line), manual script (copy the line from an item page).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a copied licence line at commit 37105ab.
- **Arabic and RTL:** A copied line keeps its own direction.

### MKT-18603 A licence line on an item a reader may not install

- **Parent / sub-features:** child of MKT-18600, children MKT-18603.1 (the reader), MKT-18603.2 (the line), MKT-18603.3 (limits)
- **What it does:** Keeps the terms readable to a reader who can only look at an item.
- **Rules and edge cases:**
  - 1. A reader who may not install an item still reads its licence line, on the rule in MKT-17003.
  - 2. The app never hides a line for a reader who cannot install.
  - 3. The app keeps the line's own words as the publisher set them.
  - 4. The app never shows a line as a condition of installing when no install is offered.
  - 5. The app keeps the item's own price beside the line.
  - 6. The app never shows a line about access.
  - 7. A reader whose access changes later sees the same line on the page.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page; states: line readable.
- **Repo placement:** `packages/core/src/plugin.ts`.
- **Dependencies:** MKT-18600, MKT-17003.
- **Acceptance:**
  - [ ] Line readable.
  - [ ] Words as set.
  - [ ] No condition shown.
  - [ ] Price beside it.
  - [ ] Same line later.
- **Test plan:** unit (line for a blocked reader), manual script (open an item you may not install and read its line).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a licence line for a reader who cannot install at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-18604 What a licence line never does

- **Parent / sub-features:** child of MKT-18600, children MKT-18604.1 (no terms), MKT-18604.2 (no report), MKT-18604.3 (limits)
- **What it does:** Keeps a licence line from stating terms the app invented, changing an install or reaching anyone else.
- **Rules and edge cases:**
  - 1. A licence line never states a term the publisher did not set, on the rule in MKT-18601.
  - 2. The app never changes an installed item's own terms for a new line.
  - 3. The app never reports which licence lines a reader read.
  - 4. The app never tells a publisher that a reader opened their item's line.
  - 5. The app never sends a licence line to another service to be read.
  - 6. The app never shows a licence line as the app's own promise.
  - 7. The help states in one sentence that a licence line is the publisher's own words.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** MKT-18600, MKT-18601.
- **Acceptance:**
  - [ ] No invented terms.
  - [ ] Installed terms kept.
  - [ ] Nothing reported.
  - [ ] Nothing sent out.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (open an item and read the help).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a licence line may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
