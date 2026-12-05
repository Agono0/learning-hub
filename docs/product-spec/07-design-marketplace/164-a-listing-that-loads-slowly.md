# 07.164 Design marketplace: a listing that loads slowly

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Browsing with no connection is MKT-7800 and a preview that moves is MKT-13400. Items are read through `packages/db/src/repos/online.ts`.

### MKT-16400 A listing that loads slowly

- **Parent / sub-features:** child of MKT-13400, children MKT-16400.1 (the page), MKT-16400.2 (the pictures), MKT-16400.3 (limits)
- **What it does:** Keeps a listing readable while its pictures are still arriving.
- **Rules and edge cases:**
  - 1. A listing whose pictures are still arriving shows the item's name, its publisher and its description first and the app never waits for the pictures.
  - 2. The app keeps each picture's own space so the page does not jump when they arrive, on the rule in MKT-11800.
  - 3. The app never shows a broken picture frame for one that is still coming.
  - 4. The app shows the install button while the pictures load and the app never disables it for that.
  - 5. The app never shows a line about a slow connection.
  - 6. The app never loads a picture the reader cannot see on their screen.
  - 7. The app keeps the reader's place on the page when a picture arrives above them and the app never shifts their scroll.
- **Data:** item facts read before its pictures.
- **API and events:** GET `/api/marketplace/items/:id`.
- **UI:** the item page; states: pictures loading, loaded.
- **Repo placement:** core marketplace module, web item page (path unknown at 37105ab).
- **Dependencies:** MKT-13400, MKT-7800, MKT-11800.
- **Acceptance:**
  - [ ] Text first.
  - [ ] Picture space kept.
  - [ ] No broken frame.
  - [ ] Install button usable.
  - [ ] Scroll not shifted.
- **Test plan:** UI (a throttled connection), manual script (open a listing on a slow network).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/online.ts` holds items and screenshots at commit 37105ab and no rule covers a slow listing.
- **Arabic and RTL:** The picture space keeps the page's direction and the app never mirrors a picture that arrives late.

### MKT-16401 A listing that never finishes loading

- **Parent / sub-features:** child of MKT-16400, children MKT-16401.1 (the wait), MKT-16401.2 (the words), MKT-16401.3 (limits)
- **What it does:** Tells the reader in one line when a listing cannot load, instead of waiting forever.
- **Rules and edge cases:**
  - 1. A listing that does not load within a short wait shows one line that it could not load and the app never spins forever.
  - 2. The app offers a way to try again and the app never retries on its own more than once.
  - 3. The app never shows the page half filled with another item's facts.
  - 4. The app keeps the reader's place in the list they came from and the app never loses it.
  - 5. The app never shows an error code to the reader.
  - 6. The app never counts a failed load as a visit.
  - 7. The app keeps the item's saved state if the reader saved it, on the rule in MKT-9500.
- **Data:** none.
- **API and events:** the item read reports a failure.
- **UI:** the item page; states: loading, failed.
- **Repo placement:** core marketplace module, web item page (path unknown).
- **Dependencies:** MKT-16400, MKT-4200, MKT-9500.
- **Acceptance:**
  - [ ] One line shown.
  - [ ] Try again offered.
  - [ ] No mixed facts.
  - [ ] Place kept.
  - [ ] No error code.
- **Test plan:** unit (failed load), manual script (open a listing with the network cut).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a listing that never loads at commit 37105ab.
- **Arabic and RTL:** The line is translated.

### MKT-16402 A listing opened from a search result while it loads

- **Parent / sub-features:** child of MKT-16400, children MKT-16402.1 (the return), MKT-16402.2 (the results), MKT-16402.3 (limits)
- **What it does:** Keeps a reader's results in place when they go back from a slow listing.
- **Rules and edge cases:**
  - 1. Going back from a listing that is still loading returns the reader to their results at once and the app never waits for the listing.
  - 2. The app keeps the reader's place in the results and their search words, on the rule in MKT-13900.
  - 3. The app never reloads the results for a return.
  - 4. The app never shows a partly loaded listing in the results' place.
  - 5. The app never counts the return as a new search.
  - 6. The app never shows a line about a listing that was left.
  - 7. The app keeps the listing's load going in the background only if the reader goes forward again.
- **Data:** none.
- **API and events:** none.
- **UI:** the results and the item page; states: returned, still loading.
- **Repo placement:** core marketplace module, web search page (path unknown).
- **Dependencies:** MKT-16400, MKT-13900.
- **Acceptance:**
  - [ ] Immediate return.
  - [ ] Place and words kept.
  - [ ] Results not reloaded.
  - [ ] Not counted as a search.
  - [ ] No line shown.
- **Test plan:** UI (back from a loading listing), manual script (open a slow listing and go back).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a return from a slow listing at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-16403 A listing whose pictures load one at a time

- **Parent / sub-features:** child of MKT-16400, children MKT-16403.1 (the order), MKT-16403.2 (the viewer), MKT-16403.3 (limits)
- **What it does:** Keeps a slow set of screenshots in the publisher's order as they arrive.
- **Rules and edge cases:**
  - 1. Pictures that arrive one at a time keep their places and the app never fills a gap with the next picture, on the rule in MKT-8700.
  - 2. The app shows a picture in the viewer as soon as it arrives and the app never waits for all of them.
  - 3. The app never shows a picture twice in the viewer because it arrived twice.
  - 4. The app keeps the reader's place in the viewer when a later picture arrives.
  - 5. The app never reorders the set by which picture loaded first.
  - 6. The app never shows a line about pictures arriving.
  - 7. The app never counts a picture as seen before it is shown.
- **Data:** screenshots by position.
- **API and events:** none.
- **UI:** the screenshot viewer; states: one loaded, all loaded.
- **Repo placement:** core marketplace module, web viewer (path unknown).
- **Dependencies:** MKT-16400, MKT-8700, MKT-8400.
- **Acceptance:**
  - [ ] Order kept.
  - [ ] First picture usable.
  - [ ] Not shown twice.
  - [ ] Viewer place kept.
  - [ ] No line shown.
- **Test plan:** UI (screenshots loading one by one), manual script (open a listing with many shots on a slow network).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers pictures arriving one at a time at commit 37105ab.
- **Arabic and RTL:** Each picture keeps its own direction as it arrives.

### MKT-16404 What a slow listing never does

- **Parent / sub-features:** child of MKT-16400, children MKT-16404.1 (no fake state), MKT-16404.2 (no report), MKT-16404.3 (limits)
- **What it does:** Keeps a slow listing from showing a state it does not have, reporting the reader or loading the whole marketplace.
- **Rules and edge cases:**
  - 1. A slow listing never shows the item as installed or withdrawn before its facts arrive.
  - 2. The app never shows a count of zero while the real number is still coming.
  - 3. The app never reports how long a listing took to load and never counts slow loads.
  - 4. The app never tells a publisher that their listing is slow.
  - 5. The app never downloads every picture of every listing to fill a page, on the rule in MKT-13800.
  - 6. The app never shows a line asking the reader to wait longer.
  - 7. The help states in one sentence that a listing shows its facts before its pictures.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** MKT-16400, MKT-13800.
- **Acceptance:**
  - [ ] No state before facts.
  - [ ] No zero count.
  - [ ] Nothing reported.
  - [ ] Publisher not told.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (open a listing on a slow network and read the help).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a slow listing may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
