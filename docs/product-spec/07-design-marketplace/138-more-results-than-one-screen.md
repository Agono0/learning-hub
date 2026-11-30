# 07.138 Design marketplace: more results than one screen

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Search order is MKT-9400 and a search with no match is MKT-7900. Items are read through `packages/db/src/repos/online.ts` and shaped in `packages/core/src/online/index.ts`.

### MKT-13800 A search with more results than fit

- **Parent / sub-features:** child of MKT-9400, children MKT-13800.1 (the first screen), MKT-13800.2 (the next), MKT-13800.3 (limits)
- **What it does:** Shows the first screen of results at once and lets the user bring the next ones without losing their place.
- **Rules and edge cases:**
  - 1. A search shows its first screen of results and the app never waits for every result before drawing any.
  - 2. The user brings the next results with one control at the end of the list and the app never loads them on a scroll alone.
  - 3. The app keeps the results already shown in their order and the app never repeats one on the next screen.
  - 4. The app never changes the order between one screen and the next, on the rule in MKT-9400.
  - 5. The app never shows a number of screens or a count of all results.
  - 6. The app never shows a line about more results beyond the control.
  - 7. A user who comes back to the search sees the first screen again and the app never keeps their old place.
- **Data:** items read in the order set by MKT-9400; no new column.
- **API and events:** GET `/api/marketplace/search?q=&after=` returns the next screen.
- **UI:** search results; states: first screen, next screen, last screen.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`, web page for search (path unknown at 37105ab).
- **Dependencies:** MKT-9400, MKT-7900.
- **Acceptance:**
  - [ ] First screen drawn at once.
  - [ ] One control brings the next.
  - [ ] No repeat between screens.
  - [ ] Order steady.
  - [ ] No total count.
- **Test plan:** unit (next screen after a cursor), handler test (two screens with no overlap), manual script (search a common word).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/online.ts` reads items at commit 37105ab and no search route returns a next screen.
- **Arabic and RTL:** The control sits at the list's end in both directions and the results keep the page's direction.

### MKT-13801 A next screen that fails to load

- **Parent / sub-features:** child of MKT-13800, children MKT-13801.1 (the fail), MKT-13801.2 (the words), MKT-13801.3 (limits)
- **What it does:** Keeps the results a user already has when the next screen does not arrive.
- **Rules and edge cases:**
  - 1. A next screen that fails leaves the results already on screen and the app never clears the list.
  - 2. The app shows one short line at the end of the list saying the next results did not come and the app never shows a code.
  - 3. The app never retries on its own and the user brings the next screen with the same control.
  - 4. The app never scrolls the user back to the top of the list.
  - 5. The app never reports a failed screen to anyone.
  - 6. A failed screen while the app is offline says so in the same one line and the app never shows a second message.
  - 7. The app never marks the results already shown as out of date.
- **Data:** none.
- **API and events:** none.
- **UI:** search results; states: failed screen, offline, retried.
- **Repo placement:** core marketplace module, web page for search (path unknown).
- **Dependencies:** MKT-13800.
- **Acceptance:**
  - [ ] Results kept.
  - [ ] One short line.
  - [ ] No retry on its own.
  - [ ] Place kept.
  - [ ] Nothing reported.
- **Test plan:** unit (failed next screen), UI (block the request), manual script (go offline and ask for the next screen).
- **Sources:** our design.
- **Baseline:** `[ ]` no next screen exists at commit 37105ab.
- **Arabic and RTL:** The line is translated and sits at the list's end.

### MKT-13802 A next screen and the user's own filters

- **Parent / sub-features:** child of MKT-13800, children MKT-13802.1 (the filters), MKT-13802.2 (the list), MKT-13802.3 (limits)
- **What it does:** Keeps the next screen inside the filters the user set, so a list never widens without them knowing.
- **Rules and edge cases:**
  - 1. A next screen keeps the filters the user set and the app never drops one to fill the screen.
  - 2. The app never widens a search because the next screen came back short.
  - 3. A user who changes a filter after a first screen sees a new first screen and the app never appends to the old list.
  - 4. The app never keeps a result that fails a filter the user set later.
  - 5. The app never shows the filters above every screen and keeps them at the top once.
  - 6. The app never shows a line about filters when the next screen arrives.
  - 7. A next screen with nothing left shows the end of the list and the app never shows a no results page, on the rule in MKT-7900.
- **Data:** none.
- **API and events:** GET `/api/marketplace/search` takes the filters with the cursor.
- **UI:** search results; states: filters set, filter changed, list ended.
- **Repo placement:** core marketplace module, web page for search (path unknown).
- **Dependencies:** MKT-13800, MKT-7900.
- **Acceptance:**
  - [ ] Filters kept across screens.
  - [ ] No widening.
  - [ ] Filter change starts a new list.
  - [ ] Filters shown once.
  - [ ] End of list at the end.
- **Test plan:** unit (filters with a cursor), manual script (filter, then ask for the next screen).
- **Sources:** our design.
- **Baseline:** `[ ]` no next screen exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-13803 A next screen on a slow connection

- **Parent / sub-features:** child of MKT-13800, children MKT-13803.1 (the wait), MKT-13803.2 (a second press), MKT-13803.3 (limits)
- **What it does:** Keeps a user from asking for the same screen twice while the first ask is still on its way.
- **Rules and edge cases:**
  - 1. A control pressed while a screen is on its way does nothing more and the app never sends a second request.
  - 2. The app shows the control as busy while it waits and the app never shows a spinner over the results.
  - 3. A screen that comes back after the user has left the search is dropped and the app never adds it to another list.
  - 4. The app never keeps more than one screen request open at a time.
  - 5. A screen that comes back late is added once and the app never adds it twice.
  - 6. The app never shows a line about waiting.
  - 7. A user who presses the control after a failure gets one more try and the app never loops.
- **Data:** none.
- **API and events:** one request at a time per search.
- **UI:** search results; states: busy, added, dropped.
- **Repo placement:** core marketplace module, web page for search (path unknown).
- **Dependencies:** MKT-13800, MKT-13801.
- **Acceptance:**
  - [ ] No second request.
  - [ ] Control shows busy.
  - [ ] Late screen dropped after leaving.
  - [ ] Added once.
  - [ ] One retry after a failure.
- **Test plan:** unit (double press), manual script (throttle, press twice).
- **Sources:** our design.
- **Baseline:** `[ ]` no next screen exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-13804 What a next screen never does

- **Parent / sub-features:** child of MKT-13800, children MKT-13804.1 (no count), MKT-13804.2 (no report), MKT-13804.3 (limits)
- **What it does:** Keeps the next screen a plain continuation and not a place to sell, rank or count.
- **Rules and edge cases:**
  - 1. The app never puts a promoted item at the top of a next screen.
  - 2. The app never counts how many screens a user looked at.
  - 3. The app never reports which screens were seen to anyone.
  - 4. The app never tells a publisher where their item came in a long list.
  - 5. The app never loads a next screen before the user asks and never loads one while the app is idle.
  - 6. The app never keeps the results of a search after the user leaves the screen.
  - 7. The help states in one sentence that results come in order with no promoted place.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** MKT-13800, MKT-9400.
- **Acceptance:**
  - [ ] No promoted place.
  - [ ] No screen count.
  - [ ] Nothing reported.
  - [ ] Nothing loaded before an ask.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no prefetch runs, manual script (search, leave, come back).
- **Sources:** our design.
- **Baseline:** `[ ]` no next screen exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
