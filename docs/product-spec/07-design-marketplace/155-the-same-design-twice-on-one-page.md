# 07.155 Design marketplace: the same design twice on one page

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Two designs on one page are MKT-10300 and installing into a page with blocks is MKT-9300. Page items are written through `packages/db/src/repos/online.ts`.

### MKT-15500 The same design twice on one page

- **Parent / sub-features:** child of MKT-10300, children MKT-15500.1 (the second install), MKT-15500.2 (the page), MKT-15500.3 (limits)
- **What it does:** Puts a design on a page a second time as its own set of blocks, not as a copy of the first.
- **Rules and edge cases:**
  - 1. A second install of one design on one page lands as a second set of blocks and the app never refuses it.
  - 2. The app keeps the two sets apart and the app never edits one when the user edits the other.
  - 3. The app never counts the second install twice for the design's install count, on the rule in MKT-13201.
  - 4. The app never shares one set's settings with the other.
  - 5. The app keeps the two sets' places on the page and the app never interleaves their blocks.
  - 6. The app never shows a line about a design being on the page twice.
  - 7. The app never asks the user whether they meant to install it twice.
- **Data:** page items written per install with their own ids.
- **API and events:** POST `/api/pages/:id/items` twice; emits `page.item.added` per install.
- **UI:** the page body; states: one set, two sets.
- **Repo placement:** db repo `packages/db/src/repos/online.ts`, db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** MKT-10300, MKT-9300, MKT-13201.
- **Acceptance:**
  - [ ] Second set installed.
  - [ ] Sets kept apart.
  - [ ] Counted once.
  - [ ] Own settings each.
  - [ ] No question asked.
- **Test plan:** unit (two installs of one design), manual script (install a design twice on one page).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/online.ts` holds install rows at commit 37105ab and no rule covers one design installed twice on a page.
- **Arabic and RTL:** Each set of blocks keeps the page's direction and the app never flips one to tell them apart.

### MKT-15501 Taking one of the two sets off the page

- **Parent / sub-features:** child of MKT-15500, children MKT-15501.1 (the removal), MKT-15501.2 (the other set), MKT-15501.3 (limits)
- **What it does:** Removes one set of blocks while the other stays installed and untouched.
- **Rules and edge cases:**
  - 1. Removing one set leaves the other on the page and the app never removes both.
  - 2. The app keeps the design installed on the device while one set goes and the app never uninstalls it, on the rule in MKT-11100.
  - 3. The app keeps the other set's own settings and its place on the page.
  - 4. The app never lowers the design's install count for a removal, on the rule in MKT-13201.
  - 5. The app never asks the user which set to remove and removes the one they pointed at.
  - 6. The app never shows a line after a removal.
  - 7. The app keeps the page's block count right after the removal, on the rule in DSG-4900.
- **Data:** page items removed for one install.
- **API and events:** DELETE `/api/pages/:id/items/:itemId`.
- **UI:** the page body; states: two sets, one set.
- **Repo placement:** db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-15500, MKT-11100, MKT-13201.
- **Acceptance:**
  - [ ] Other set kept.
  - [ ] Design still installed.
  - [ ] Settings kept.
  - [ ] Count unchanged.
  - [ ] No line shown.
- **Test plan:** unit (remove one of two sets), manual script (install twice, remove one).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers removing one of two sets at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-15502 A design installed twice and then updated

- **Parent / sub-features:** child of MKT-15500, children MKT-15502.1 (the update), MKT-15502.2 (the sets), MKT-15502.3 (limits)
- **What it does:** Keeps the user's own edits on both sets when the design gets an update.
- **Rules and edge cases:**
  - 1. An update to a design that sits twice on a page reaches both sets and the app never updates one only.
  - 2. The app keeps each set's own edits and the app never writes over them with the new version, on the rule in MKT-10800.
  - 3. The app never merges the two sets into one after an update.
  - 4. The app shows the update once and the app never asks the user to apply it twice.
  - 5. The app keeps each set's place on the page through the update.
  - 6. The app never shows a line about two sets being updated.
  - 7. The app never counts an update as a new install, on the rule in MKT-13201.
- **Data:** page items with their own edited flags.
- **API and events:** the update writes both sets.
- **UI:** the page body; states: updated, edited sets kept.
- **Repo placement:** db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-15500, MKT-10800, MKT-7400.
- **Acceptance:**
  - [ ] Both sets updated.
  - [ ] Edits kept.
  - [ ] Not merged.
  - [ ] One prompt only.
  - [ ] Not counted as new.
- **Test plan:** unit (update with two sets), manual script (install twice, edit one set, update the design).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers an update with two sets at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-15503 A design twice on a page the reader cannot edit

- **Parent / sub-features:** child of MKT-15500, children MKT-15503.1 (the owner), MKT-15503.2 (the reader), MKT-15503.3 (limits)
- **What it does:** Keeps a second install from landing on a page someone else owns without permission.
- **Rules and edge cases:**
  - 1. A second install of a design on a page the reader does not own is refused and the app never adds it, on the rule in MKT-14300.
  - 2. The app shows the install as unavailable and the app never shows an error after a tap.
  - 3. The app never asks the page's owner to allow a second set in a message.
  - 4. The app keeps the first set installed and the app never removes it for the refusal.
  - 5. The app never counts a refused install, on the rule in MKT-13201.
  - 6. The app never shows a line about the page's owner.
  - 7. The app keeps the reader's own saved item and never removes it, on the rule in MKT-9500.
- **Data:** page ownership read before the install.
- **API and events:** the install endpoint refuses a page the reader does not own.
- **UI:** the item page; states: install available, unavailable.
- **Repo placement:** db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-15500, MKT-14300, MKT-9500.
- **Acceptance:**
  - [ ] Install refused.
  - [ ] Shown as unavailable.
  - [ ] First set kept.
  - [ ] Not counted.
  - [ ] No line shown.
- **Test plan:** unit (install on another's page), manual script (try a second install on a shared page).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a second install on another's page at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-15504 What two sets never do

- **Parent / sub-features:** child of MKT-15500, children MKT-15504.1 (no link), MKT-15504.2 (no report), MKT-15504.3 (limits)
- **What it does:** Keeps two sets of one design from being linked, counted twice or reported as one.
- **Rules and edge cases:**
  - 1. Two sets never share an id and the app never edits one through the other.
  - 2. The app never links the sets so that a change to one shows in the other.
  - 3. The app never counts one reader's two sets as two readers, on the rule in MKT-13201.
  - 4. The app never reports that a design sits twice on a page.
  - 5. The app never tells a publisher that one reader installed their design twice.
  - 6. The app never shows a line suggesting the user remove one of the two sets.
  - 7. The help states in one sentence that a design can sit on a page more than once.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** MKT-15500, MKT-13201.
- **Acceptance:**
  - [ ] Ids separate.
  - [ ] No link between sets.
  - [ ] Counted once.
  - [ ] Nothing reported.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (install twice, read the item's count).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what two sets may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
