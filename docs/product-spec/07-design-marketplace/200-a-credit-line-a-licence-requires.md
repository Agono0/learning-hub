# 07.200 Design marketplace: a credit line a licence requires

**Status:** reachable - `packages/core/src/plugin-loader.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The licence line is MKT-9100, a theme's own package format is MKT-700, and a licence the reader accepts before installing is MKT-16200.

### MKT-20000 A credit line a licence requires

- **Parent / sub-features:** child of MKT-9100, children MKT-20000.1 (the credit), MKT-20000.2 (the reader), MKT-20000.3 (limits)
- **What it does:** Shows the credit a licence asks for as part of the licence line, and never adds a credit the publisher did not ask for.
- **Rules and edge cases:**
  - 1. A licence that asks for a credit shows the credit in its own words and the app never rewrites it.
  - 2. The app never adds a credit to an item whose licence asks for none.
  - 3. The credit sits with the licence line and the app never puts it in the item's description or its name.
  - 4. The app never makes the credit a link and never sends the reader anywhere from it.
  - 5. A credit naming a person or a project keeps its own characters and the app never transliterates it, on the rule in MKT-19500.
  - 6. The app never shows the credit on the installed list, and never on the item's own screens.
  - 7. The app never checks that a reader has given the credit anywhere.
- **Data:** the licence line's own text.
- **API and events:** none.
- **UI:** the item page; states: credit given, none.
- **Repo placement:** `packages/core/src/plugin.ts` for the licence line.
- **Dependencies:** MKT-9100.
- **Acceptance:**
  - [ ] Credit as written.
  - [ ] Nothing added.
  - [ ] Beside the licence line.
  - [ ] No link.
  - [ ] Never checked.
- **Test plan:** unit (licence line with a credit), manual script (open a listing whose licence asks for a credit).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds the licence line at commit 37105ab and no rule covers a credit inside it.
- **Arabic and RTL:** The credit keeps its own script and direction inside the line.

### MKT-20001 A licence that asks for a credit inside the item

- **Parent / sub-features:** child of MKT-20000, children MKT-20001.1 (the item), MKT-20001.2 (the reader), MKT-20001.3 (limits)
- **What it does:** Says when a licence asks for the credit to show inside the item's own screens, and never adds that credit for the reader.
- **Rules and edge cases:**
  - 1. A licence that asks for a credit inside the item's screens says so in the licence line and the app never adds it to the item itself.
  - 2. The item shows whatever its publisher built and the app never inserts a line into it.
  - 3. The app never tells the reader they must edit the item to add a credit.
  - 4. The app never shows the item as breaking its licence for missing a credit.
  - 5. The reader can read the requirement before installing, on the rule in MKT-16200.
  - 6. The app never blocks an install because a credit is required.
  - 7. The app never reports a reader to a publisher for a missing credit, on the rule in MKT-4700.
- **Data:** the licence line's own text.
- **API and events:** none.
- **UI:** the item page; states: credit inside the item, no credit.
- **Repo placement:** `packages/core/src/plugin.ts` for the licence line; `packages/core/src/plugin-loader.ts` for the item.
- **Dependencies:** MKT-20000, MKT-16200.
- **Acceptance:**
  - [ ] Stated before install.
  - [ ] Nothing inserted.
  - [ ] Nothing asked of the reader.
  - [ ] Install allowed.
  - [ ] Nothing reported.
- **Test plan:** unit (licence line text), manual script (install an item whose licence asks for an inside credit).
- **Sources:** our design.
- **Baseline:** no rule covers a credit asked for inside an item at commit 37105ab; the item loader is `packages/core/src/plugin-loader.ts`.
- **Arabic and RTL:** Direction independent.

### MKT-20002 A credit a theme carries for the items it includes

- **Parent / sub-features:** child of MKT-20000, children MKT-20002.1 (the theme), MKT-20002.2 (the reader), MKT-20002.3 (limits)
- **What it does:** Keeps the credits a theme owes for the items it includes where the theme's own page can show them, and never puts them on the items' pages.
- **Rules and edge cases:**
  - 1. A theme that includes an item owes that item's credit and the app never shows the theme's own credits on the item's page.
  - 2. The app never merges two items' credits into one line.
  - 3. The app never adds a credit to a theme's page that the theme's publisher did not write.
  - 4. The app never checks a theme's credits against the items it includes.
  - 5. A reader who installs the theme alone sees the theme's own credits and the app never shows the items' credits to them, on the rule in MKT-19800.
  - 6. The app never blocks a theme because its credits are missing.
  - 7. The app never changes the wording of a credit in either place.
- **Data:** the licence lines of the items a theme includes.
- **API and events:** none.
- **UI:** the theme's own page; states: credits written, none.
- **Repo placement:** `packages/core/src/plugin.ts` for the licence lines; `packages/core/src/plugin-loader.ts` for the theme.
- **Dependencies:** MKT-20000, MKT-19800.
- **Acceptance:**
  - [ ] Credits stay on their own page.
  - [ ] No merge.
  - [ ] Nothing added.
  - [ ] Nothing checked.
  - [ ] Theme not blocked.
- **Test plan:** unit (credits per page), manual script (open a theme page and the pages of the items it includes).
- **Sources:** our design.
- **Baseline:** no rule covers a theme's credits for the items it includes at commit 37105ab.
- **Arabic and RTL:** Each credit keeps its own script.

### MKT-20003 A reader who shares a design with its credit

- **Parent / sub-features:** child of MKT-20000, children MKT-20003.1 (the share), MKT-20003.2 (the reader), MKT-20003.3 (limits)
- **What it does:** Keeps a licence's credit with a design a reader shares, and never adds a credit the licence did not ask for.
- **Rules and edge cases:**
  - 1. A shared design page carries the item's licence line as the item page shows it, on the rule in MKT-8600.
  - 2. The app never adds the reader's own name to the credit.
  - 3. The app never writes a credit into a file the reader exports.
  - 4. A licence that asks for a credit wherever the design appears is shown to the reader before they share, on the rule in MKT-20000.
  - 5. The app never checks what the reader writes when they share the design.
  - 6. The app never removes the licence line from a shared page.
  - 7. A shared page opened by someone without an account still shows the credit.
- **Data:** the licence line's own text.
- **API and events:** none.
- **UI:** the shared page; states: credit shown.
- **Repo placement:** `packages/core/src/plugin.ts` for the licence line.
- **Dependencies:** MKT-20000, MKT-8600.
- **Acceptance:**
  - [ ] Licence line carried.
  - [ ] Nothing added.
  - [ ] Nothing written into a file.
  - [ ] Nothing checked.
  - [ ] Line never removed.
- **Test plan:** unit (shared page text), manual script (share an item page and read the shared copy).
- **Sources:** our design.
- **Baseline:** no rule covers a credit on a shared design page at commit 37105ab.
- **Arabic and RTL:** The credit keeps its own direction on the shared page.

### MKT-20004 A credit the publisher changes

- **Parent / sub-features:** child of MKT-20000, children MKT-20004.1 (the change), MKT-20004.2 (the reader), MKT-20004.3 (limits)
- **What it does:** Shows a credit's new wording after the publisher changes it, and never keeps the old credit on the item's page.
- **Rules and edge cases:**
  - 1. A publisher who changes a credit shows the new words from the next load and the app never keeps the old credit beside them.
  - 2. The app never tells the reader the credit changed, on the rule in MKT-18600.
  - 3. An installed item keeps working through the change, on the rule in MKT-19503.
  - 4. The app never asks the reader to accept a change that only touches a credit.
  - 5. A credit that names a different person is shown as it is and the app never keeps both names.
  - 6. The app never treats the change as an update to the item, on the rule in MKT-7400.
  - 7. The app keeps the item's own page as it was for a reader already reading it until their next load.
- **Data:** the licence line's own text.
- **API and events:** none.
- **UI:** the item page; states: old credit, new credit.
- **Repo placement:** `packages/core/src/plugin.ts` for the licence line.
- **Dependencies:** MKT-20000, MKT-18600.
- **Acceptance:**
  - [ ] New words shown.
  - [ ] Nothing said.
  - [ ] Item keeps working.
  - [ ] Nothing asked.
  - [ ] Not an update.
- **Test plan:** unit (credit after a change), manual script (change a credit and reload the page).
- **Sources:** our design.
- **Baseline:** no rule covers a changed credit at commit 37105ab; the licence line is in `packages/core/src/plugin.ts`.
- **Arabic and RTL:** The new credit keeps its own script and direction.
