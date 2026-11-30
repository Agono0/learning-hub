# 07.106 Design marketplace: two listings with similar names

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts` and the marketplace routes. The order of results is MKT-9400; a publisher's name is MKT-9003.

### MKT-10600 Two items whose names look alike

- **Parent / sub-features:** child of MKT-8300, children MKT-10600.1 (both listed), MKT-10600.2 (telling them apart), MKT-10600.3 (limits)
- **What it does:** Lets two items hold names that differ by a letter, and shows a reader enough to tell them apart.
- **Rules and edge cases:**
  - 1. Two items may hold names that differ by one letter, a space or a capital, and the app never refuses the second name.
  - 2. A result row shows each item's publisher beside its name, so a reader can tell two alike names apart.
  - 3. The app never marks a name as taken, similar or unavailable.
  - 4. Where two names are identical, the app shows the same words twice and each row's publisher tells them apart.
  - 5. The app never adds a number to a name to make it unique, on the rule in DSG-10604 for page names.
  - 6. The app never hides one of two alike names from a reader and never asks a publisher to change theirs.
  - 7. The app never orders two alike names by which was published first.
- **Data:** listings.
- **API and events:** none.
- **UI:** the results page.
- **Repo placement:** marketplace listing.
- **Dependencies:** MKT-8300.
- **Acceptance:**
  - [ ] Alike names allowed.
  - [ ] Publisher shown in the row.
  - [ ] No taken mark.
  - [ ] No numbering.
  - [ ] No hiding.
- **Test plan:** unit (publish two alike names), copy review of the rows.
- **Sources:** our design.
- **Baseline:** `[ ]` no listing exists; `apps/web/src/lib/plugins.ts` exposes only `ensurePluginsLoaded(): Promise<unknown>`.
- **Arabic and RTL:** Names follow their own direction and the row mirrors.

### MKT-10601 An item named like the app

- **Parent / sub-features:** child of MKT-10600, children MKT-10601.1 (the name), MKT-10601.2 (the words), MKT-10601.3 (limits)
- **What it does:** Keeps an item from reading as though the app published it.
- **Rules and edge cases:**
  - 1. An item's name may not repeat the app's own name or a word the app reserves, and the app refuses such a name in one line.
  - 2. A name that holds the app's name beside other words is refused too, so an item never reads as the app's own.
  - 3. The app never tells a publisher which words are reserved and never shows a list of them.
  - 4. A name refused for this reason leaves the item's earlier name in place.
  - 5. The app never renames an item on its own to remove the app's name.
  - 6. The app never checks an item's words for the app's name, and a description may name the app freely.
  - 7. The app never refuses a publisher's name for the same reason, since a publisher's name follows its own rule, on the rule in MKT-9003.
- **Data:** listing.
- **API and events:** none.
- **UI:** the publisher's editor.
- **Repo placement:** marketplace settings.
- **Dependencies:** MKT-10600.
- **Acceptance:**
  - [ ] App's name refused in a title.
  - [ ] Refusal is one line.
  - [ ] No list of reserved words.
  - [ ] Earlier name kept.
  - [ ] Descriptions unaffected.
- **Test plan:** unit (title cases with the app's name), copy review of the line.
- **Sources:** our design.
- **Baseline:** `[ ]` no publisher editor exists.
- **Arabic and RTL:** The line is translated.

### MKT-10602 A reader searching for one of two alike names

- **Parent / sub-features:** child of MKT-10600, children MKT-10602.1 (the query), MKT-10602.2 (the order), MKT-10602.3 (limits)
- **What it does:** Shows both alike items in a search, in the order the rules give, without picking one for the reader.
- **Rules and edge cases:**
  - 1. A query that matches both names shows both rows, and the app never shows only the closer match.
  - 2. An exact match stands first, and a name that differs by a letter follows, on the rule in MKT-9400.
  - 3. The app never asks the reader which item they meant and never offers a choice before the results.
  - 4. A reader's own installed item among the two shows as installed and keeps its place in the order.
  - 5. The app never merges two alike names into one row and never shows one row for two items.
  - 6. The app never marks the closer match as the right one.
  - 7. A search whose two matches are identical in name shows both and nothing that tells them apart beyond the publisher.
- **Data:** listings.
- **API and events:** none.
- **UI:** the results page.
- **Repo placement:** marketplace search.
- **Dependencies:** MKT-10600.
- **Acceptance:**
  - [ ] Both rows shown.
  - [ ] Exact match first.
  - [ ] No choice asked.
  - [ ] Installed item keeps its place.
  - [ ] No merged row.
- **Test plan:** unit (query matching two alike names), copy review of the rows.
- **Sources:** our design.
- **Baseline:** `[ ]` no search exists.
- **Arabic and RTL:** The rows mirror.

### MKT-10603 An item renamed to look like another

- **Parent / sub-features:** child of MKT-10600, children MKT-10603.1 (the rename), MKT-10603.2 (the other publisher), MKT-10603.3 (limits)
- **What it does:** Keeps a rename from reaching a reader's installed list or another publisher's notice.
- **Rules and edge cases:**
  - 1. A publisher may rename an item to match another's name, and the app allows it, on the rule in MKT-10600.
  - 2. A reader who installed the item sees the new name in their installed list at their next open, and the app sends no notice.
  - 3. The app never tells the other publisher that their name now matches another listing.
  - 4. A rename never changes an item's address, so a link a reader holds still opens the item, on the rule in MKT-9800.
  - 5. The app never keeps an item's earlier names and never shows one on the listing.
  - 6. A rename never changes an item's licence or its categories.
  - 7. The app never marks a renamed item as new and never moves it in a browse.
- **Data:** listing.
- **API and events:** none.
- **UI:** the listing page, the installed list.
- **Repo placement:** marketplace settings.
- **Dependencies:** MKT-10600.
- **Acceptance:**
  - [ ] Rename allowed.
  - [ ] Installed list shows the new name.
  - [ ] No notice to anyone.
  - [ ] Address unchanged.
  - [ ] Earlier names not kept.
- **Test plan:** unit (rename an installed item), check the address and the installed list.
- **Sources:** our design.
- **Baseline:** `[ ]` no install record exists.
- **Arabic and RTL:** Direction follows the item's own text.

### MKT-10604 What similar names do not cause

- **Parent / sub-features:** child of MKT-10600, children MKT-10604.1 (no ranking by name), MKT-10604.2 (no report), MKT-10604.3 (limits)
- **What it does:** Keeps a likeness in names from moving a listing in any order or raising a report.
- **Rules and edge cases:**
  - 1. A name that looks like another's never lowers an item in results and never pushes another up.
  - 2. The app never counts how many items hold alike names and never reports it.
  - 3. A reader cannot report an item for its name, and the app offers no such report.
  - 4. The app never refuses a publisher a second item whose name is close to their own first.
  - 5. No copy warns a reader that two items have alike names.
  - 6. The app never treats a likeness in names as a likeness in designs, on the rule in MKT-10504.
  - 7. The help states in one sentence that two items may hold alike names and each shows its publisher.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-10600.
- **Acceptance:**
  - [ ] No ranking effect.
  - [ ] Nothing counted.
  - [ ] No report for a name.
  - [ ] No refusal of a close name.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check the results' order with alike names.
- **Sources:** our design.
- **Baseline:** `[ ]` no search exists.
- **Arabic and RTL:** The sentence is translated.
