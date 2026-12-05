# 07.246 Design marketplace: an item that needs an account on another service

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. What an installed item contains is MKT-3000, a support channel that names its owner is MKT-2100, and the plugin surface is `packages/core/src/plugin.ts`.

### MKT-24600 An item that needs an account on another service

- **Parent / sub-features:** child of MKT-3000, children MKT-24600.1 (the need), MKT-24600.2 (the reader), MKT-24600.3 (limits)
- **What it does:** Tells a reader when an item needs an account somewhere else, and never asks them for that account's own password.
- **Rules and edge cases:**
  - 1. An item that needs an account elsewhere says so before the reader installs it, on the rule in MKT-3000.
  - 2. The app never asks a reader for another service's own password, on the rule in MKT-24604.
  - 3. A reader who installs the item sees the same need on its own page, on the rule in MKT-5700.
  - 4. The app never creates an account on another service for the reader, on the rule in MKT-24604.
  - 5. An item that needs no account elsewhere shows a plain line, on the rule in MKT-24602.
  - 6. The app never words the need as a promise that the other service is free, on the rule in MKT-24604.
  - 7. A reader who has no account elsewhere still installs the item, on the rule in MKT-5700.
- **Data:** the item's own stated needs.
- **API and events:** none.
- **UI:** the listing; states: needs an account.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's own record.
- **Dependencies:** MKT-3000.
- **Acceptance:**
  - [ ] Need stated first.
  - [ ] No password asked.
  - [ ] Install still allowed.
  - [ ] Nothing created.
  - [ ] No promise.
- **Test plan:** unit (need stored), manual script (read an item that needs an account elsewhere).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/plugin.ts` holds an item's own record at commit 37105ab and no rule covers an account on another service.
- **Arabic and RTL:** The line follows the page's own direction.

### MKT-24601 An item whose account elsewhere stopped working

- **Parent / sub-features:** child of MKT-24600, children MKT-24601.1 (the break), MKT-24601.2 (the reader), MKT-24601.3 (limits)
- **What it does:** Shows a reader that the other service no longer accepts their account, and never blames the item for it.
- **Rules and edge cases:**
  - 1. An item whose other account stopped working shows that plainly, on the rule in MKT-24600.
  - 2. The app never says the item itself is broken when the other service refused, on the rule in MKT-24300.
  - 3. A reader whose account stopped keeps the item installed, on the rule in MKT-3000.
  - 4. The app never tries the reader's own account again in the background, on the rule in MKT-24604.
  - 5. A reader who fixes the other account finds the item working, on the rule in MKT-24600.
  - 6. The app never tells the publisher which reader's account stopped.
  - 7. A reader whose account stopped sees the item's own support channel named, on the rule in MKT-2100.
- **Data:** the item's own stated needs.
- **API and events:** none.
- **UI:** the listing; states: account refused.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's own record.
- **Dependencies:** MKT-24600.
- **Acceptance:**
  - [ ] Refusal shown.
  - [ ] Item not blamed.
  - [ ] Stays installed.
  - [ ] No retry.
  - [ ] Support named.
- **Test plan:** unit (refused state), manual script (revoke the other account and open the item).
- **Sources:** our design.
- **Baseline:** no rule covers an item whose account elsewhere stopped at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-24602 An item that needs nothing from another service

- **Parent / sub-features:** child of MKT-24600, children MKT-24602.1 (the plain), MKT-24602.2 (the reader), MKT-24602.3 (limits)
- **What it does:** Says plainly that an item needs nothing elsewhere, and never leaves a reader guessing.
- **Rules and edge cases:**
  - 1. An item that needs nothing elsewhere says so in one line, on the rule in MKT-24600.
  - 2. The app never leaves the line out and lets a reader guess, on the rule in MKT-24604.
  - 3. A reader who installs such an item sees no other service named, on the rule in MKT-3000.
  - 4. The app never adds a need the publisher did not state, on the rule in MKT-24204.
  - 5. A publisher who states nothing at all shows the plain line too, on the rule in MKT-24600.
  - 6. The app never counts the plain line as a promise about the item's own quality.
  - 7. A reader who reads the plain line and installs gets the same install as any other, on the rule in MKT-5700.
- **Data:** the item's own stated needs.
- **API and events:** none.
- **UI:** the listing; states: nothing needed.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's own record.
- **Dependencies:** MKT-24600.
- **Acceptance:**
  - [ ] One plain line.
  - [ ] No other service named.
  - [ ] Nothing added.
  - [ ] Same install.
  - [ ] No quality claim.
- **Test plan:** unit (plain state), manual script (read an item with no other service).
- **Sources:** our design.
- **Baseline:** no rule covers an item that needs nothing elsewhere at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-24603 A reader who removes the item and keeps the other account

- **Parent / sub-features:** child of MKT-24600, children MKT-24603.1 (the removal), MKT-24603.2 (the reader), MKT-24603.3 (limits)
- **What it does:** Removes an item that used another service without touching the reader's own account there.
- **Rules and edge cases:**
  - 1. Removing the item leaves the reader's own account elsewhere as it was, on the rule in MKT-24604.
  - 2. The app never closes an account on another service when an item is removed, on the rule in MKT-24600.
  - 3. A reader who removes the item keeps what the item made in the other service, on the rule in MKT-3000.
  - 4. The app never asks the other service to delete anything, on the rule in MKT-24604.
  - 5. A reader who removes and reinstalls the item finds their account still working, on the rule in MKT-24600.
  - 6. The app never tells the publisher that the reader removed the item, on the rule in MKT-2100.
  - 7. A reader who removes the item sees no line about the other service afterwards, on the rule in MKT-24602.
- **Data:** the item's own record.
- **API and events:** none.
- **UI:** the listing; states: removed.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's own record.
- **Dependencies:** MKT-24600.
- **Acceptance:**
  - [ ] Account untouched.
  - [ ] Nothing closed.
  - [ ] Nothing deleted.
  - [ ] Reinstall works.
  - [ ] No line after.
- **Test plan:** unit (removal path), manual script (remove an item that used another service).
- **Sources:** our design.
- **Baseline:** no rule covers removing an item that used another service at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-24604 What a need for another account never changes

- **Parent / sub-features:** child of MKT-24600, children MKT-24604.1 (the limits), MKT-24604.2 (the reader), MKT-24604.3 (limits)
- **What it does:** Keeps a stated need a fact the publisher gives, and never a change to the item, the reader's own accounts, or the price.
- **Rules and edge cases:**
  - 1. A stated need never changes the item's own price or version, on the rule in MKT-11000.
  - 2. A stated need never changes the licence line, on the rule in MKT-9100.
  - 3. A stated need never changes a reader's own account on another service, on the rule in MKT-24603.
  - 4. A stated need never changes an item's own count of installs, on the rule in MKT-13200.
  - 5. A stated need never reaches another item's own page.
  - 6. A stated need never changes what a search finds, on the rule in MKT-19900.
  - 7. A stated need never changes what a reader who bought keeps, on the rule in MKT-9300.
- **Data:** the item's own stated needs.
- **API and events:** none.
- **UI:** the listing; states: any need.
- **Repo placement:** `packages/core/src/plugin.ts` for the item's own record.
- **Dependencies:** MKT-24600.
- **Acceptance:**
  - [ ] Price untouched.
  - [ ] Licence untouched.
  - [ ] Accounts untouched.
  - [ ] Count unchanged.
  - [ ] Purchase kept.
- **Test plan:** unit (need has no other effect), manual script (read two items, one with a need).
- **Sources:** our design.
- **Baseline:** no rule covers what a need for another account never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
