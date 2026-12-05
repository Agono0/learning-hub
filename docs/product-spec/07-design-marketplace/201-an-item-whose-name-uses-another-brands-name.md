# 07.201 Design marketplace: an item whose name uses another brand's name

**Status:** reachable - `apps/web/src/lib/plugins.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The item's name is held in `packages/core/src/plugin.ts`, reporting a listing is MKT-18100, and a rename is MKT-11700.

### MKT-20100 An item whose name uses another brand's name

- **Parent / sub-features:** child of MKT-18100, children MKT-20100.1 (the name), MKT-20100.2 (the reader), MKT-20100.3 (limits)
- **What it does:** Keeps a listing's name as its publisher wrote it, and never decides on its own that a name belongs to someone else.
- **Rules and edge cases:**
  - 1. The app never changes a name because it holds a word another company uses.
  - 2. The app never hides a listing because of its name alone.
  - 3. A reader can report the name, on the rule in MKT-18100, and the app keeps the listing up until someone answers the report.
  - 4. The app never adds a note to the item page saying a name is disputed.
  - 5. The app never checks a name against a list of brands.
  - 6. The app never tells a publisher their name is taken before they publish.
  - 7. The app never renames a listing on its own, on the rule in MKT-11700.
- **Data:** the item's own name.
- **API and events:** none.
- **UI:** the item page; states: name as written.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's name.
- **Dependencies:** MKT-18100.
- **Acceptance:**
  - [ ] Name kept.
  - [ ] Listing stays up.
  - [ ] Report offered.
  - [ ] No note added.
  - [ ] Never renamed.
- **Test plan:** unit (name kept), manual script (open a listing whose name holds a brand's word).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds the item's name at commit 37105ab and no rule covers a name that uses another brand's word.
- **Arabic and RTL:** A brand's Latin name stays Latin inside a right to left name.

### MKT-20101 A name that copies a popular item's name

- **Parent / sub-features:** child of MKT-20100, children MKT-20101.1 (the copy), MKT-20101.2 (the reader), MKT-20101.3 (limits)
- **What it does:** Keeps two listings with one name apart for a reader who is looking for the one they heard about, without ranking one above the other for its name.
- **Rules and edge cases:**
  - 1. Two listings with one name both appear in a search and the app never hides the second, on the rule in MKT-19903.
  - 2. The app never puts one above the other because it was listed first.
  - 3. The app never marks one as the original.
  - 4. Each listing opens its own page and the app never opens the other one.
  - 5. The app never adds a word to one name to tell them apart, on the rule in MKT-19900.
  - 6. A reader who reports one of the two reports that one and the app never takes down both, on the rule in MKT-18100.
  - 7. The app never shows the reader which of the two has more installs as a way to tell them apart, on the rule in MKT-19300.
- **Data:** the items' own names.
- **API and events:** none.
- **UI:** search results; states: one item, two.
- **Repo placement:** `packages/core/src/plugin.ts` for the items' names.
- **Dependencies:** MKT-20100.
- **Acceptance:**
  - [ ] Both appear.
  - [ ] No order for age.
  - [ ] Nothing marked original.
  - [ ] Report one only.
  - [ ] No install figure to tell them apart.
- **Test plan:** unit (two results), manual script (search a name two listings share).
- **Sources:** our design.
- **Baseline:** no rule covers a copied name at commit 37105ab; names are in `packages/core/src/plugin.ts`.
- **Arabic and RTL:** Direction independent.

### MKT-20102 A reader who reports a name

- **Parent / sub-features:** child of MKT-20100, children MKT-20102.1 (the report), MKT-20102.2 (the reader), MKT-20102.3 (limits)
- **What it does:** Takes a report about a name without asking the reader for anything the app does not need, and never tells the publisher who reported.
- **Rules and edge cases:**
  - 1. The report form names the listing and asks nothing the reader has not already given, on the rule in MKT-18100.
  - 2. The app never asks the reader to prove they own a brand.
  - 3. The app never shows the reader's own name to the publisher, on the rule in MKT-4700.
  - 4. The app never tells the reader what happened to the report.
  - 5. A reader who reports the same listing twice makes one report and the app never counts two.
  - 6. The app never blocks the reader from installing the listing while the report is open.
  - 7. The app never takes the listing down on a single report.
- **Data:** the report and the listing it names.
- **API and events:** none.
- **UI:** the report form; states: report sent.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing; the report in `apps/web/src/lib/plugins.ts`.
- **Dependencies:** MKT-20100.
- **Acceptance:**
  - [ ] Short form.
  - [ ] Nothing to prove.
  - [ ] Reporter hidden.
  - [ ] Nothing told back.
  - [ ] One report.
- **Test plan:** unit (report recorded once), manual script (report a name and reload the form).
- **Sources:** our design.
- **Baseline:** no rule covers reporting a name at commit 37105ab; the listing is in `packages/core/src/plugin.ts`.
- **Arabic and RTL:** The form follows the reader's own direction.

### MKT-20103 A name a publisher changes after a report

- **Parent / sub-features:** child of MKT-20100, children MKT-20103.1 (the change), MKT-20103.2 (the reader), MKT-20103.3 (limits)
- **What it does:** Keeps a listing's links and installs working when its publisher renames it after a report, and never keeps the old name in front of readers.
- **Rules and edge cases:**
  - 1. A rename after a report keeps every link working, on the rule in MKT-19400.
  - 2. Readers see the new name from their next load and the app never shows both names.
  - 3. The app never tells a reader the name changed because of a report.
  - 4. The app never closes the report on its own because the name changed.
  - 5. An installed item keeps working through the rename, on the rule in MKT-19503.
  - 6. The app never asks the publisher to confirm the rename to the reporter.
  - 7. The app never treats the rename as an update to the item, on the rule in MKT-7400.
- **Data:** the item's own name.
- **API and events:** none.
- **UI:** the item page; states: old name, new name.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's name.
- **Dependencies:** MKT-20100, MKT-19400.
- **Acceptance:**
  - [ ] Links work.
  - [ ] One name shown.
  - [ ] Nothing said.
  - [ ] Report stays open.
  - [ ] Not an update.
- **Test plan:** unit (rename after a report), manual script (rename a reported listing and follow an old link).
- **Sources:** our design.
- **Baseline:** no rule covers a rename after a report at commit 37105ab.
- **Arabic and RTL:** The new name keeps its own script.

### MKT-20104 The name a search shows for a reported item

- **Parent / sub-features:** child of MKT-20100, children MKT-20104.1 (the search), MKT-20104.2 (the reader), MKT-20104.3 (limits)
- **What it does:** Keeps a reported listing in search results under its own name, and never marks it or pushes it down.
- **Rules and edge cases:**
  - 1. A reported listing appears in results as any other and the app never hides it while the report is open.
  - 2. The app never moves a reported listing down the order, on the rule in MKT-9400.
  - 3. The app never marks a result as reported.
  - 4. A listing taken down after a report leaves the results and the app says nothing about why, on the rule in MKT-9900.
  - 5. The app never tells a reader that a report exists on a listing they are looking at.
  - 6. The app never blocks the item's page while a report is open.
  - 7. A listing cleared after a report stays in the results with its own name, on the rule in MKT-20100.
- **Data:** the listing's own name and the report's state.
- **API and events:** none.
- **UI:** search results; states: report open, closed.
- **Repo placement:** `packages/core/src/plugin.ts` for the listing.
- **Dependencies:** MKT-20100, MKT-20102.
- **Acceptance:**
  - [ ] Still listed.
  - [ ] Order unchanged.
  - [ ] Nothing marked.
  - [ ] Nothing said.
  - [ ] Page open.
- **Test plan:** unit (results with a report open), manual script (report a listing and search for it).
- **Sources:** our design.
- **Baseline:** no rule covers a reported listing in results at commit 37105ab.
- **Arabic and RTL:** Direction independent.
