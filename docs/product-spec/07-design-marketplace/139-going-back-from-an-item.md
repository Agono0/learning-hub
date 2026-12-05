# 07.139 Design marketplace: going back from an item

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Search order is MKT-9400 and a saved item is MKT-9500. An item's page is MKT-9100 and a shared item page is MKT-9800.

### MKT-13900 Going back to the results from an item

- **Parent / sub-features:** child of MKT-9100, children MKT-13900.1 (the back), MKT-13900.2 (the list), MKT-13900.3 (limits)
- **What it does:** Brings a user back to the results they came from, at the place they were, with their words still in the box.
- **Rules and edge cases:**
  - 1. Going back from an item returns the user to the results they came from and the app never sends them to the front page.
  - 2. The app keeps the search words in the box and the app never clears them on a return.
  - 3. The app keeps the place in the list and the app never scrolls the user to the top.
  - 4. The app keeps the screens the user had already loaded and the app never makes them ask again.
  - 5. The app never shows a line after a return.
  - 6. A return from an item opened in another app brings the user to the results if the app still holds them and to the front page if it does not.
  - 7. The app never adds the item to the results because the user visited it.
- **Data:** the search the user last ran is held while the app is open; no column.
- **API and events:** none.
- **UI:** the item page and the results; states: return to results, return with nothing held.
- **Repo placement:** core marketplace module, web page for search (path unknown at 37105ab).
- **Dependencies:** MKT-9100, MKT-9400.
- **Acceptance:**
  - [ ] Back to the results.
  - [ ] Words kept.
  - [ ] Place kept.
  - [ ] Loaded screens kept.
  - [ ] No line shown.
- **Test plan:** UI (back from an item), manual script (search, open an item, go back).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/online/index.ts` holds the item shape at commit 37105ab and no rule covers a return to results.
- **Arabic and RTL:** The back control sits on the page's own side and the results keep their direction.

### MKT-13901 Going back from an item opened from a saved list

- **Parent / sub-features:** child of MKT-13900, children MKT-13901.1 (the back), MKT-13901.2 (the list), MKT-13901.3 (limits)
- **What it does:** Sends a user back to the saved list they came from, not to a search they never ran.
- **Rules and edge cases:**
  - 1. Going back from an item opened from the saved list returns to the saved list and the app never sends the user to search.
  - 2. The app keeps the place in the saved list and the app never scrolls it to the top.
  - 3. A user who hid the item while reading it comes back to a list without it and the app never shows the item there.
  - 4. The app never shows the item twice in the saved list after a return.
  - 5. The app never shows a line about the list changing.
  - 6. A return after the app was closed brings the user to the saved list at the top and the app never restores an old place.
  - 7. The app never adds an item to the saved list because the user opened it.
- **Data:** none.
- **API and events:** none.
- **UI:** the saved list; states: returned, item hidden meanwhile.
- **Repo placement:** core marketplace module, web page for saved items (path unknown).
- **Dependencies:** MKT-13900, MKT-9500, MKT-13700.
- **Acceptance:**
  - [ ] Back to the saved list.
  - [ ] Place kept.
  - [ ] Hidden item not shown.
  - [ ] No duplicate row.
  - [ ] Nothing added to the list.
- **Test plan:** UI (back from a saved item), manual script (open an item from the list, hide it, go back).
- **Sources:** our design.
- **Baseline:** `[ ]` no return rule exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-13902 Going back from an item opened by a link

- **Parent / sub-features:** child of MKT-13900, children MKT-13902.1 (the back), MKT-13902.2 (the words), MKT-13902.3 (limits)
- **What it does:** Handles a user who arrived from another app, where there is no list to go back to.
- **Rules and edge cases:**
  - 1. Going back from an item opened by a link from another app returns the user to that app and the app never keeps them inside the marketplace.
  - 2. The app never shows a back control that would land on a page the user never saw.
  - 3. The app never sends the user to a search they did not run.
  - 4. The app never opens the front page in place of the other app.
  - 5. The app never shows a line about where the user came from.
  - 6. A user who arrived by a link and then searched sees a back control for the search and the app never mixes the two.
  - 7. The app never counts returns.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page; states: arrived by link, searched after.
- **Repo placement:** core marketplace module, web page for the item (path unknown).
- **Dependencies:** MKT-13900, MKT-9800.
- **Acceptance:**
  - [ ] Back goes to the other app.
  - [ ] No false back control.
  - [ ] No invented search.
  - [ ] Front page not used as a stand in.
  - [ ] Search back appears after a search.
- **Test plan:** UI (open by link, press back), manual script (open a link, search, press back).
- **Sources:** our design.
- **Baseline:** `[ ]` no return rule exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-13903 A back control that would lose a user's work

- **Parent / sub-features:** child of MKT-13900, children MKT-13903.1 (the work), MKT-13903.2 (the words), MKT-13903.3 (limits)
- **What it does:** Keeps a half written item from being lost when the user goes back to the results.
- **Rules and edge cases:**
  - 1. Going back while an item is half written keeps what the user typed and the app never throws it away.
  - 2. The app never asks the user to confirm a back press.
  - 3. The app keeps the half written item in the app's own holding place and the app never sends it anywhere.
  - 4. A user who comes back to the item finds what they typed and the app never shows an empty form.
  - 5. The app never keeps a half written item after the user leaves the marketplace for good.
  - 6. The app never shows a line about saved work when the user goes back.
  - 7. A half written item never appears in a search result or on a publisher's list.
- **Data:** drafts held by the app while it is open; no column.
- **API and events:** none.
- **UI:** the item's edit screen; states: half written, back pressed, returned.
- **Repo placement:** core marketplace module, web page for publishers (path unknown).
- **Dependencies:** MKT-13900, MKT-13600.
- **Acceptance:**
  - [ ] Typed text kept.
  - [ ] No confirmation asked.
  - [ ] Nothing sent.
  - [ ] Text back on return.
  - [ ] Draft never listed.
- **Test plan:** unit (draft held and read), UI (back with a half written item), manual script (type, go back, return).
- **Sources:** our design.
- **Baseline:** `[ ]` no draft holding exists at commit 37105ab.
- **Arabic and RTL:** A half written Arabic item keeps its direction and its letters when the user returns.

### MKT-13904 What going back never does

- **Parent / sub-features:** child of MKT-13900, children MKT-13904.1 (no state change), MKT-13904.2 (no report), MKT-13904.3 (limits)
- **What it does:** Keeps a back press from changing what the user saved, installed or hid.
- **Rules and edge cases:**
  - 1. Going back never installs, saves or hides an item and the app never treats a visit as a choice.
  - 2. The app never removes an item from a page because the user went back from it.
  - 3. The app never reports a visit to a publisher and never counts visits.
  - 4. The app never changes the order of the results because a user went back.
  - 5. The app never shows a line asking the user to save or install on the way out.
  - 6. The app never keeps a visit in a record the user can see.
  - 7. The help states in one sentence that going back leaves everything as it was.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** MKT-13900.
- **Acceptance:**
  - [ ] Nothing installed or saved.
  - [ ] Page untouched.
  - [ ] Nothing reported.
  - [ ] Order unchanged.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no visit counting path exists, manual script (open an item, go back).
- **Sources:** our design.
- **Baseline:** `[ ]` no visit record exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
