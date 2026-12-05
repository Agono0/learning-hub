# 07.270 Design marketplace: the marketplace's own notices to a reader

**Status:** reachable - `packages/core/src/plugin.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The notices a publisher receives are MKT-4800, an update available for an installed item is MKT-7400, and reader settings live in `packages/db/src/repos/canvas.ts`.

### MKT-27000 The marketplace's own notices to a reader

- **Parent / sub-features:** child of MKT-4800, children MKT-27000.1 (the notice), MKT-27000.2 (the user), MKT-27000.3 (limits)
- **What it does:** Tells a reader when something they own changes, and never sends a notice about an item they do not own.
- **Rules and edge cases:**
  - 1. A notice goes to a reader for the items they own or follow, on the rule in MKT-7400.
  - 2. The app never sends a notice about an item the reader does not own, on the rule in MKT-27004.
  - 3. A reader who gets a notice sees which item it is about in the first line, on the rule in MKT-27000.
  - 4. The app never sends the same notice twice for one change, on the rule in MKT-27004.
  - 5. A reader who turns notices off for an item still sees the change on its page, on the rule in MKT-27001.
  - 6. The app never bundles two items' own notices into one that hides one of them, on the rule in MKT-27000.
  - 7. A reader who gets a notice about an update sees the version it names, on the rule in MKT-7400.
- **Data:** the reader's own items and the notices sent.
- **API and events:** none.
- **UI:** the notices list; states: a change to an owned item.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the reader's own notices.
- **Dependencies:** MKT-4800.
- **Acceptance:**
  - [ ] Only owned or followed items.
  - [ ] Item named first.
  - [ ] One notice per change.
  - [ ] Page still shows the change.
  - [ ] Version named.
- **Test plan:** unit (notice path), manual script (update an installed item and read the reader's notices).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds a reader's own notices at commit 37105ab and no rule covers what the marketplace tells a reader.
- **Arabic and RTL:** A notice reads in the reader's own language and direction, and the item's own name keeps its direction inside it.

### MKT-27001 A notice the reader turns off

- **Parent / sub-features:** child of MKT-27000, children MKT-27001.1 (the off switch), MKT-27001.2 (the user), MKT-27001.3 (limits)
- **What it does:** Stops a reader's notices for one item or for all of them, and never turns off a notice the reader needs to keep an item working.
- **Rules and edge cases:**
  - 1. A reader turns notices off for one item or for every item, on the rule in MKT-27000.
  - 2. The app never keeps sending notices after the reader turned them off, on the rule in MKT-27004.
  - 3. A reader who turns notices off sees the setting where they turned it off, on the rule in MKT-27001.
  - 4. The app never turns off a notice about a payment or a refund, on the rule in MKT-22600.
  - 5. A reader who turns notices back on sees the next change again, on the rule in MKT-27000.
  - 6. The app never counts a turned off notice as a missed one, on the rule in MKT-27001.
  - 7. A reader who turns off notices on one device sees the same setting on their other device, on the rule in MKT-27001.
- **Data:** the reader's own notice settings.
- **API and events:** none.
- **UI:** the notices list; states: notices off.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the reader's own notices.
- **Dependencies:** MKT-27000.
- **Acceptance:**
  - [ ] Nothing sent after off.
  - [ ] Setting visible.
  - [ ] Payment notices kept.
  - [ ] Back on works.
  - [ ] Setting follows the reader.
- **Test plan:** unit (off path), manual script (turn notices off and update an installed item).
- **Sources:** our design.
- **Baseline:** no rule covers a notice the reader turns off at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-27002 A notice about an item the reader removed

- **Parent / sub-features:** child of MKT-27000, children MKT-27002.1 (the removed item), MKT-27002.2 (the user), MKT-27002.3 (limits)
- **What it does:** Stops notices for an item a reader removed, and never keeps telling them about something they no longer have.
- **Rules and edge cases:**
  - 1. A reader who removes an item stops getting its notices, on the rule in MKT-27000.
  - 2. The app never sends an update notice for an item the reader removed, on the rule in MKT-27004.
  - 3. A reader who removes an item they follow for changes keeps the follow unless they end it, on the rule in MKT-27002.
  - 4. The app never removes a reader's own saved copy of an item's page, on the rule in MKT-27002.
  - 5. A reader who installs the item again gets its notices again, on the rule in MKT-27000.
  - 6. The app never counts a stopped notice as a lost item, on the rule in MKT-27002.
  - 7. A reader who removes an item still gets a notice about a refund for it, on the rule in MKT-22600.
- **Data:** the reader's own items and notices.
- **API and events:** none.
- **UI:** the notices list; states: item removed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the reader's own notices.
- **Dependencies:** MKT-27000.
- **Acceptance:**
  - [ ] Notices stop.
  - [ ] Follow kept unless ended.
  - [ ] Saved copy kept.
  - [ ] Notices back on reinstall.
  - [ ] Refund notice kept.
- **Test plan:** unit (removal path), manual script (remove an installed item and update it as a publisher).
- **Sources:** our design.
- **Baseline:** no rule covers a notice about an item the reader removed at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-27003 A notice in another language

- **Parent / sub-features:** child of MKT-27000, children MKT-27003.1 (the language), MKT-27003.2 (the user), MKT-27003.3 (limits)
- **What it does:** Writes a notice in the reader's own language and never mixes two languages in one line.
- **Rules and edge cases:**
  - 1. A notice is written in the reader's own app language, on the rule in MKT-27000.
  - 2. The app never mixes the reader's language with the publisher's in one line, on the rule in MKT-27004.
  - 3. A reader whose language has no notice text sees the app's own default and that it is one, on the rule in MKT-27003.
  - 4. The app never translates an item's own name inside a notice, on the rule in MKT-27003.
  - 5. A reader who changes the app's own language gets later notices in it, on the rule in MKT-27000.
  - 6. The app never sends a notice in a language the reader turned off, on the rule in MKT-27003.
  - 7. A reader who gets a notice with a right to left item name sees the name in its own direction, on the rule in MKT-27003.
- **Data:** the reader's own notices.
- **API and events:** none.
- **UI:** the notices list; states: another language.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the reader's own notices.
- **Dependencies:** MKT-27000.
- **Acceptance:**
  - [ ] Reader's language.
  - [ ] No mixing.
  - [ ] Default named.
  - [ ] Names untranslated.
  - [ ] Name direction kept.
- **Test plan:** unit (language path), manual script (read notices in two app languages).
- **Sources:** our design.
- **Baseline:** no rule covers a notice in another language at commit 37105ab.
- **Arabic and RTL:** This entry is the right to left case: an item's own Arabic name inside an English notice keeps its own direction.

### MKT-27004 What a notice never changes

- **Parent / sub-features:** child of MKT-27000, children MKT-27004.1 (the limits), MKT-27004.2 (the user), MKT-27004.3 (limits)
- **What it does:** Keeps a notice a message, and never a change to the item, the reader's own installs, or the publisher's own counts.
- **Rules and edge cases:**
  - 1. A notice never changes the item's own files or version, on the rule in `packages/core/src/plugin.ts`.
  - 2. A notice never changes the reader's own installed list, on the rule in MKT-27000.
  - 3. A notice never changes the item's own install count, on the rule in MKT-13200.
  - 4. A notice never changes the reader's own notice settings beyond what they chose, on the rule in MKT-27001.
  - 5. A notice never changes another reader's own notices, on the rule in MKT-27004.
  - 6. A notice never changes the publisher's own view of who owns the item, on the rule in MKT-27004.
  - 7. A notice never changes what a search finds for the item, on the rule in MKT-27002.
- **Data:** none.
- **API and events:** none.
- **UI:** the notices list; states: any notice.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the reader's own notices.
- **Dependencies:** MKT-27000.
- **Acceptance:**
  - [ ] Files kept.
  - [ ] Installs kept.
  - [ ] Counts kept.
  - [ ] Settings kept.
  - [ ] Search unchanged.
- **Test plan:** unit (no stored change), manual script (read notices and compare the item and the installed list).
- **Sources:** our design.
- **Baseline:** no rule covers what a notice never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
