# 07.182 Design marketplace: an item withdrawn while another depends on it

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Withdrawing a published item is MKT-9900 and declaring what an item needs is MKT-2500. Item needs are declared in `packages/core/src/plugin.ts`.

### MKT-18200 An item withdrawn while another depends on it

- **Parent / sub-features:** child of MKT-9900, children MKT-18200.1 (the pair), MKT-18200.2 (the reader), MKT-18200.3 (limits)
- **What it does:** Keeps an item that another item needs installed and working after it is withdrawn.
- **Rules and edge cases:**
  - 1. An item withdrawn while another item needs it stays installed for readers who had it and the app never removes it, on the rule in MKT-9900.
  - 2. The app keeps the other item working on the same rule as before.
  - 3. The app never offers the withdrawn item to a new reader.
  - 4. The app never tells a reader that the item was withdrawn while their other item needs it.
  - 5. The app keeps the withdrawn item's own settings.
  - 6. The app never shows a line about a dependency.
  - 7. A reader who installs the dependent item after the withdrawal sees one line that it needs an item they cannot get.
- **Data:** the item's own needs.
- **API and events:** none.
- **UI:** the installed list; states: withdrawn but needed.
- **Repo placement:** `packages/core/src/plugin.ts`.
- **Dependencies:** MKT-9900, MKT-2500.
- **Acceptance:**
  - [ ] Withdrawn item kept.
  - [ ] Dependent item works.
  - [ ] Not offered to new readers.
  - [ ] Settings kept.
  - [ ] New reader gets one line.
- **Test plan:** unit (withdrawal with a dependent), manual script (withdraw an item another installed item needs).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` declares an item's needs at commit 37105ab and no rule covers a withdrawal with a dependent item.
- **Arabic and RTL:** Direction independent.

### MKT-18201 A dependent item the reader never installed

- **Parent / sub-features:** child of MKT-18200, children MKT-18201.1 (the need), MKT-18201.2 (the reader), MKT-18201.3 (limits)
- **What it does:** Keeps an item from starting when something it needs was never installed.
- **Rules and edge cases:**
  - 1. An item that needs another item which the reader does not have shows one line saying what is missing and the app never starts it half way.
  - 2. The app names the missing item in that line and the app never names a publisher.
  - 3. The app offers no control that fails to install it.
  - 4. The app keeps the reader's own settings for the item they installed.
  - 5. The app never installs the missing item on its own.
  - 6. The app never shows a line about a network.
  - 7. A reader who installs the missing item finds the other one working with its settings kept.
- **Data:** the item's own needs, on the rule in MKT-2500.
- **API and events:** none.
- **UI:** the item page; states: needs missing item.
- **Repo placement:** `packages/core/src/plugin.ts`.
- **Dependencies:** MKT-18200, MKT-2500.
- **Acceptance:**
  - [ ] One line naming the missing item.
  - [ ] Not started half way.
  - [ ] No failing control.
  - [ ] Settings kept.
  - [ ] Works after installing the missing item.
- **Test plan:** unit (missing dependency), manual script (open an item whose need is not installed).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers an item whose need is not installed at commit 37105ab.
- **Arabic and RTL:** The line is translated and the item's name keeps its own direction.

### MKT-18202 An item that needs an item from another publisher

- **Parent / sub-features:** child of MKT-18200, children MKT-18202.1 (the publisher), MKT-18202.2 (the reader), MKT-18202.3 (limits)
- **What it does:** Keeps one publisher from learning what another publisher's item needs.
- **Rules and edge cases:**
  - 1. An item that needs another publisher's item names that item to the reader and the app never shows the pair to either publisher.
  - 2. The app never tells a publisher that their item is needed by another.
  - 3. The app keeps each item's own page and its own publisher name.
  - 4. The app never counts a need as an install for either item, on the rule in MKT-13201.
  - 5. The app keeps a reader's saved items apart, on the rule in MKT-9500.
  - 6. The app never shows a line about a publisher in the line about a need.
  - 7. A withdrawal of either item follows the rule in MKT-18200.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page; states: need across publishers.
- **Repo placement:** `packages/core/src/plugin.ts`.
- **Dependencies:** MKT-18200, MKT-13201, MKT-9500.
- **Acceptance:**
  - [ ] Item named to the reader.
  - [ ] Publishers not told.
  - [ ] Pages kept apart.
  - [ ] Needs not counted as installs.
  - [ ] Withdrawal follows MKT-18200.
- **Test plan:** unit (cross publisher need), manual script (open an item that needs another publisher's item).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a need across publishers at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-18203 A reader who removes the item another one needs

- **Parent / sub-features:** child of MKT-18200, children MKT-18203.1 (the removal), MKT-18203.2 (the other item), MKT-18203.3 (limits)
- **What it does:** Keeps a removal from taking another item down with it without the reader knowing.
- **Rules and edge cases:**
  - 1. A reader who removes an item another item needs keeps the other item and the app never removes it too, on the rule in MKT-11100.
  - 2. The app shows the other item as needing something missing on the next look, on the rule in MKT-18201.
  - 3. The app never stops the reader from removing the item.
  - 4. The app never removes the dependent item on its own.
  - 5. The app keeps the dependent item's own settings.
  - 6. The app never shows a line about a dependency at the moment of removal.
  - 7. A reader who installs the removed item again finds the other one working.
- **Data:** the reader's own install list.
- **API and events:** none.
- **UI:** the installed list; states: need broken.
- **Repo placement:** `packages/core/src/plugin.ts`.
- **Dependencies:** MKT-18200, MKT-11100, MKT-18201.
- **Acceptance:**
  - [ ] Other item kept.
  - [ ] Shown as needing something.
  - [ ] Removal allowed.
  - [ ] Settings kept.
  - [ ] Works again after a reinstall.
- **Test plan:** unit (removal of a needed item), manual script (remove an item another one needs).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a reader removing a needed item at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-18204 What a need never does

- **Parent / sub-features:** child of MKT-18200, children MKT-18204.1 (no install), MKT-18204.2 (no report), MKT-18204.3 (limits)
- **What it does:** Keeps a need from installing anything, blocking a listing or reporting a reader.
- **Rules and edge cases:**
  - 1. A need never installs another item for the reader, on the rule in MKT-18201.
  - 2. The app never blocks a listing from being published for naming a need.
  - 3. The app never hides an item from results for its needs, on the rule in MKT-9400.
  - 4. The app never reports which items a reader installed to satisfy a need.
  - 5. The app never tells a publisher which readers needed their item.
  - 6. The app never counts a need as an install for the publisher's numbers, on the rule in MKT-13201.
  - 7. The help states in one sentence that an item may name another item it needs.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** MKT-18200, MKT-9400, MKT-13201.
- **Acceptance:**
  - [ ] No install made.
  - [ ] Listing still published.
  - [ ] Still in results.
  - [ ] Nothing reported.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (open an item with a need and read the help).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a need may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
