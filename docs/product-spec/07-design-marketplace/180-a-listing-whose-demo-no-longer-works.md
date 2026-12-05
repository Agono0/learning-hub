# 07.180 Design marketplace: a listing whose demo no longer works

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. What the item page states is MKT-6400 and sharing a link to an item is MKT-8600. Item fields are declared in `packages/core/src/plugin.ts`.

### MKT-18000 A listing whose demo no longer works

- **Parent / sub-features:** child of MKT-6400, children MKT-18000.1 (the demo), MKT-18000.2 (the reader), MKT-18000.3 (limits)
- **What it does:** Keeps a dead demo from making a listing look broken.
- **Rules and edge cases:**
  - 1. A demo that no longer opens shows one line in its own place and the app never shows a broken frame.
  - 2. The app keeps the listing's own description, price and licence line readable, on the rule in MKT-9100.
  - 3. The app never opens the demo's address in another app.
  - 4. The app never retries the demo more than twice for one visit.
  - 5. The app keeps the listing installable where it can be installed.
  - 6. The app never shows a line about a network.
  - 7. A listing whose demo fails twice shows the line for that reader from then on.
- **Data:** none.
- **API and events:** none.
- **UI:** the item page; states: demo works, demo dead.
- **Repo placement:** `packages/core/src/plugin.ts`.
- **Dependencies:** MKT-6400, MKT-9100.
- **Acceptance:**
  - [ ] One line in place.
  - [ ] Text still readable.
  - [ ] Two retries at most.
  - [ ] Still installable.
  - [ ] Line stays after two failures.
- **Test plan:** unit (dead demo), manual script (open a listing whose demo address does not resolve).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` declares an item's demo at commit 37105ab and no rule covers a demo that no longer works.
- **Arabic and RTL:** The line follows the page's direction.

### MKT-18001 A demo that opens in the app

- **Parent / sub-features:** child of MKT-18000, children MKT-18001.1 (the frame), MKT-18001.2 (the reader), MKT-18001.3 (limits)
- **What it does:** Keeps a demo inside the app from reaching the reader's own pages or data.
- **Rules and edge cases:**
  - 1. A demo that opens inside the app shows its own frame and the app never lets it read the reader's pages.
  - 2. The app keeps the demo's own controls inside its frame.
  - 3. The app never lets a demo write to the reader's account.
  - 4. The app never opens a demo's link in the reader's own browser without them.
  - 5. The app keeps a demo's own sound silent until the reader starts it.
  - 6. The app never shows a line about a demo's safety.
  - 7. A reader who closes the demo returns to the listing where they were.
- **Data:** none.
- **API and events:** none.
- **UI:** the demo frame; states: open, closed.
- **Repo placement:** `packages/core/src/plugin.ts`.
- **Dependencies:** MKT-18000.
- **Acceptance:**
  - [ ] Demo framed.
  - [ ] No access to pages.
  - [ ] No writes to the account.
  - [ ] Sound silent until started.
  - [ ] Return to the listing.
- **Test plan:** unit (demo sandbox), manual script (open an item's demo and try to reach the reader's pages).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a demo opening inside the app at commit 37105ab.
- **Arabic and RTL:** The frame keeps the page's own direction.

### MKT-18002 A demo that takes a long time to open

- **Parent / sub-features:** child of MKT-18000, children MKT-18002.1 (the wait), MKT-18002.2 (the reader), MKT-18002.3 (limits)
- **What it does:** Keeps a slow demo from holding the listing's own page.
- **Rules and edge cases:**
  - 1. A demo that takes a long time shows its frame with a plain loading mark and the app never blocks the listing's text.
  - 2. The app keeps the listing's own name, price and install control usable while the demo loads.
  - 3. The app never starts the demo again when the reader scrolls back to it.
  - 4. The app never shows a countdown or an estimate.
  - 5. The app never shows a line about a slow demo.
  - 6. A reader who leaves the page stops the demo loading.
  - 7. A demo that never loads shows the line from MKT-18000 after two tries.
- **Data:** none.
- **API and events:** none.
- **UI:** the demo frame; states: loading, loaded.
- **Repo placement:** `packages/core/src/plugin.ts`.
- **Dependencies:** MKT-18000.
- **Acceptance:**
  - [ ] Listing usable while it loads.
  - [ ] No restart on scroll.
  - [ ] No estimate.
  - [ ] Loading stops on leaving.
  - [ ] Line after two tries.
- **Test plan:** unit (slow demo), manual script (throttle the network and open a demo).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a demo that takes a long time to open at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-18003 A demo a reader shares

- **Parent / sub-features:** child of MKT-18000, children MKT-18003.1 (the share), MKT-18003.2 (the demo), MKT-18003.3 (limits)
- **What it does:** Keeps a shared demo from opening a listing's own page as if the reader made it.
- **Rules and edge cases:**
  - 1. A demo shared by a reader opens its own frame for the next reader and the app never shows the first reader's state in it.
  - 2. The app keeps the demo's own address apart from the listing's, on the rule in MKT-8600.
  - 3. The app never shows a demo's shared address in a search result.
  - 4. The app never lets a shared demo write to the reader's account, on the rule in MKT-18001.
  - 5. The app keeps the listing's own name beside the demo.
  - 6. The app never shows a line about a shared demo.
  - 7. A demo whose listing was withdrawn shows the line from MKT-5800 instead.
- **Data:** none.
- **API and events:** none.
- **UI:** the demo frame; states: shared.
- **Repo placement:** `packages/core/src/plugin.ts`.
- **Dependencies:** MKT-18000, MKT-8600, MKT-18001.
- **Acceptance:**
  - [ ] Fresh state for the next reader.
  - [ ] Separate address.
  - [ ] Not in search.
  - [ ] No writes to the account.
  - [ ] Withdrawn listing shows its line.
- **Test plan:** unit (demo share), manual script (share a demo and open it in another session).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a shared demo at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-18004 What a demo never does

- **Parent / sub-features:** child of MKT-18000, children MKT-18004.1 (no access), MKT-18004.2 (no report), MKT-18004.3 (limits)
- **What it does:** Keeps a demo from reading a reader's data, reporting them or running on its own.
- **Rules and edge cases:**
  - 1. A demo never reads a reader's pages, their notes or their settings, on the rule in MKT-18001.
  - 2. The app never starts a demo without the reader opening it.
  - 3. The app never reports what a reader did inside a demo.
  - 4. The app never keeps a demo's own state after the reader leaves the listing.
  - 5. The app never lets a demo ask for a permission on its own.
  - 6. The app never counts a demo opening as an install, on the rule in MKT-13201.
  - 7. The help states in one sentence that a demo shows an item and changes nothing.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** MKT-18000, MKT-18001, MKT-13201.
- **Acceptance:**
  - [ ] No reader data read.
  - [ ] No self start.
  - [ ] Nothing reported.
  - [ ] State dropped on leaving.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (open a demo and read the help).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a demo may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
