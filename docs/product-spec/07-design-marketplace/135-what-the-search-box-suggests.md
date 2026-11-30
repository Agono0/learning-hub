# 07.135 Design marketplace: what the search box suggests

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Search order is MKT-9400 and a search that finds nothing is MKT-7900. Items are shaped by `communityItemSchema` in `packages/core/src/online/index.ts`.

### MKT-13500 A suggestion under the search box

- **Parent / sub-features:** child of MKT-9400, children MKT-13500.1 (the list), MKT-13500.2 (a pick), MKT-13500.3 (limits)
- **What it does:** Offers a few item names under the search box as the user types, so a name they half remember is one press away.
- **Rules and edge cases:**
  - 1. A suggestion list appears after the user has typed three characters and the app never shows one for an empty box.
  - 2. The app suggests names from items that are listed and never from an item that was withdrawn, on the rule in MKT-9900.
  - 3. The app shows at most five suggestions and the app never scrolls the list.
  - 4. The app matches the letters the user typed wherever they fall in a name and the app never needs the name to start with them.
  - 5. The app never reorders suggestions by install count, on the rule in MKT-13204.
  - 6. A user who picks a suggestion lands on that item's page and the app never runs a search first.
  - 7. The app never shows a line when there is nothing to suggest.
- **Data:** items.name and items.id read for suggestions; no new column.
- **API and events:** GET `/api/marketplace/suggest?q=` returns up to five names with their ids.
- **UI:** the search box; states: nothing typed, three characters, suggestions shown, no suggestion.
- **Repo placement:** core marketplace module `packages/core/src/online/index.ts`, db repo `packages/db/src/repos/online.ts`, web page for search (path unknown at 37105ab).
- **Dependencies:** MKT-9400, MKT-9900, MKT-13204.
- **Acceptance:**
  - [ ] Appears at three characters.
  - [ ] Withdrawn items left out.
  - [ ] Five at most.
  - [ ] Matches anywhere in the name.
  - [ ] A pick opens the item.
- **Test plan:** unit (suggestion match), handler test (suggest with two characters), manual script (type half a name).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/online/index.ts` holds the item shape and a content check at commit 37105ab and carries no suggestion path.
- **Arabic and RTL:** A suggestion list follows the page's direction, and a Latin name keeps its own direction inside an Arabic list.

### MKT-13501 A suggestion that matches nothing

- **Parent / sub-features:** child of MKT-13500, children MKT-13501.1 (the list), MKT-13501.2 (the words), MKT-13501.3 (limits)
- **What it does:** Keeps the search box quiet when the letters match nothing, so the user is not pushed to a page of no results.
- **Rules and edge cases:**
  - 1. A suggestion list with no match closes and the app never shows an empty box under the search box.
  - 2. The app never shows a line saying nothing matched while the user is still typing.
  - 3. The app never offers a correction or a different spelling.
  - 4. The app never suggests a category, a publisher or a keyword when no name matches.
  - 5. A user who presses enter on letters with no match sees the plain no results page, on the rule in MKT-7900.
  - 6. The app never keeps the last match on screen after the user deletes letters.
  - 7. The app never shows a line about the suggestion list closing.
- **Data:** none.
- **API and events:** GET `/api/marketplace/suggest?q=` returns an empty list.
- **UI:** the search box; states: no match, list closed.
- **Repo placement:** core marketplace module, web page for search (path unknown).
- **Dependencies:** MKT-13500, MKT-7900.
- **Acceptance:**
  - [ ] List closes.
  - [ ] No line while typing.
  - [ ] No correction offered.
  - [ ] No category or publisher suggested.
  - [ ] Last match cleared.
- **Test plan:** unit (empty suggestion), UI (delete letters), manual script (type nonsense).
- **Sources:** our design.
- **Baseline:** `[ ]` no suggestion path exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-13502 A suggestion the user reaches with the arrow keys

- **Parent / sub-features:** child of MKT-13500, children MKT-13502.1 (the keys), MKT-13502.2 (the box), MKT-13502.3 (limits)
- **What it does:** Lets a user move through suggestions without leaving the keyboard, and keeps the box readable while they do.
- **Rules and edge cases:**
  - 1. The down arrow moves through suggestions and the app never moves past the last one.
  - 2. A suggestion reached with the keys shows its name in the search box and the app never runs a search while the user moves.
  - 3. Enter opens the suggested item and the app never opens a different one than the one marked.
  - 4. Escape closes the list and leaves the letters the user typed in the box.
  - 5. The app never takes a key that belongs to the user's own input method, and a suggestion is never picked while a letter is being composed.
  - 6. The app never marks a suggestion before the user moves and keeps no mark after the list closes.
  - 7. The app never shows a line about the keys.
- **Data:** none.
- **API and events:** none.
- **UI:** the search box; states: nothing marked, marked, closed with letters kept.
- **Repo placement:** core marketplace module, web page for search (path unknown).
- **Dependencies:** MKT-13500, MKT-13501.
- **Acceptance:**
  - [ ] Arrow keys move the mark.
  - [ ] Marked name fills the box.
  - [ ] Enter opens the marked item.
  - [ ] Escape keeps the letters.
  - [ ] Composing letters never picks one.
- **Test plan:** UI (keyboard only), manual script (type with an input method, press enter).
- **Sources:** our design.
- **Baseline:** `[ ]` no suggestion path exists at commit 37105ab.
- **Arabic and RTL:** Arrow keys follow the list's direction and the app never swaps them for a right to left list.

### MKT-13503 A suggestion on a slow connection

- **Parent / sub-features:** child of MKT-13500, children MKT-13503.1 (the wait), MKT-13503.2 (the words), MKT-13503.3 (limits)
- **What it does:** Keeps the search box usable while suggestions are on their way, without a spinner under every letter.
- **Rules and edge cases:**
  - 1. A suggestion request that has not come back leaves the box usable and the app never blocks typing.
  - 2. The app never shows a spinner or a line for a suggestion request.
  - 3. The app keeps only the answer to the last thing the user typed and never shows an older answer.
  - 4. A request that fails leaves the box as it was and the app never retries in a loop.
  - 5. A user who presses enter while a suggestion request is open runs the search and the app never waits for the list.
  - 6. The app never keeps suggestion answers after the user leaves the search screen.
  - 7. The app never shows a line about a slow connection.
- **Data:** none.
- **API and events:** GET `/api/marketplace/suggest?q=` only, one request at a time.
- **UI:** the search box; states: request open, answer shown, request failed.
- **Repo placement:** core marketplace module, web page for search (path unknown).
- **Dependencies:** MKT-13500, MKT-13502.
- **Acceptance:**
  - [ ] Typing never blocked.
  - [ ] No spinner.
  - [ ] Only the last answer shown.
  - [ ] No retry loop.
  - [ ] Enter works during a request.
- **Test plan:** unit (stale answer dropped), manual script (throttle the connection and type).
- **Sources:** our design.
- **Baseline:** `[ ]` no suggestion path exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-13504 What a suggestion never does

- **Parent / sub-features:** child of MKT-13500, children MKT-13504.1 (no record), MKT-13504.2 (no report), MKT-13504.3 (limits)
- **What it does:** Keeps the letters a user types in the search box out of any record and out of anyone else's hands.
- **Rules and edge cases:**
  - 1. The app never keeps the letters a user typed and never shows them again on a later visit.
  - 2. The app never sends the letters to a service beyond the suggestion request itself and never sends them to the model features.
  - 3. The app never shows a suggestion based on what the user installed before.
  - 4. The app never tells a publisher what was searched for.
  - 5. The app never counts searches and never shows a popular search list.
  - 6. The app never suggests an item a content check has not passed, on the rule in MKT-12500.
  - 7. The help states in one sentence that suggestions come from item names only.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** MKT-13500, MKT-12500.
- **Acceptance:**
  - [ ] Letters not kept.
  - [ ] Nothing sent to a model.
  - [ ] No history based suggestion.
  - [ ] Nothing told to a publisher.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no model call takes a search string, manual script (search, leave, come back).
- **Sources:** our design.
- **Baseline:** `[ ]` no suggestion path exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
