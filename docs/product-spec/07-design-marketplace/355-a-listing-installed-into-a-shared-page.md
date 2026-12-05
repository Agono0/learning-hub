# 07.355 Design marketplace: a listing installed into a shared page

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Installing into a page that already has blocks is MKT-9300, a review before installing is MKT-26900, and listing data lives in `packages/db/src/repos/canvas.ts`.

### MKT-35500 A listing installed into a shared page

- **Parent / sub-features:** child of MKT-9300, children MKT-35500.1 (the shared page), MKT-35500.2 (the reader), MKT-35500.3 (limits)
- **What it does:** Installs an item into a page other people also edit, and never changes the blocks they placed.
- **Rules and edge cases:**
  - 1. An install into a shared page leaves the others' blocks alone, on the rule in MKT-9300.
  - 2. The app never changes a block another person placed, on the rule in MKT-35504.
  - 3. A reader who installs sees which page it goes into, on the rule in MKT-35500.
  - 4. The app never changes the item's own files for the page, on the rule in MKT-35500.
  - 5. A person who edits the page sees one plain line that an item was added, on the rule in MKT-35502.
  - 6. The app never counts the install as an edit by the others, on the rule in MKT-35504.
  - 7. A reader who takes it out sees the page as the others left it, on the rule in MKT-35501.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the page; states: installed into a shared page.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-9300.
- **Acceptance:**
  - [ ] Others' blocks kept.
  - [ ] Nothing changed by surprise.
  - [ ] Page named.
  - [ ] Files kept.
  - [ ] Taking out works.
- **Test plan:** unit (shared page path), manual script (install into a page two people edit).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds listing data at commit 37105ab and no rule covers installing into a shared page.
- **Arabic and RTL:** Direction follows the page's own reading direction.

### MKT-35501 A person who did not want the item on the page

- **Parent / sub-features:** child of MKT-35500, children MKT-35501.1 (the objection), MKT-35501.2 (the person), MKT-35501.3 (limits)
- **What it does:** Lets another person on the page take an item out, and never lets them take out a block they did not add.
- **Rules and edge cases:**
  - 1. A person on the page can take the item out, on the rule in MKT-9300.
  - 2. The app never lets them take out a block they did not add, on the rule in MKT-35504.
  - 3. A person who takes it out sees one plain line that it went, on the rule in MKT-35501.
  - 4. The app never changes the item's own files for the removal, on the rule in MKT-35501.
  - 5. The reader who installed it sees it gone and keeps it in their own library, on the rule in MKT-35500.
  - 6. The app never counts the removal as a refund, on the rule in MKT-35504.
  - 7. A person who asks the reader first sees the way to do that, on the rule in MKT-35501.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the page; states: item taken out.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-35500.
- **Acceptance:**
  - [ ] Removal works.
  - [ ] Other blocks safe.
  - [ ] Line shown.
  - [ ] Files kept.
  - [ ] Library keeps it.
- **Test plan:** unit (objection path), manual script (take an installed item off a shared page).
- **Sources:** our design.
- **Baseline:** no rule covers a person who did not want the item on the page at commit 37105ab.
- **Arabic and RTL:** The line reads in the person's own direction.

### MKT-35502 A shared page where two people install at once

- **Parent / sub-features:** child of MKT-35500, children MKT-35502.1 (the clash), MKT-35502.2 (the reader), MKT-35502.3 (limits)
- **What it does:** Keeps both items when two people install at once, and never lets one install wipe the other.
- **Rules and edge cases:**
  - 1. Two installs at once both land, on the rule in MKT-9300.
  - 2. The app never lets one install wipe another, on the rule in MKT-35504.
  - 3. A reader who installs sees one plain line that the page changed, on the rule in MKT-35502.
  - 4. The app never changes either item's own files for the clash, on the rule in MKT-35502.
  - 5. A person who looks sees both items in place, on the rule in MKT-35500.
  - 6. The app never counts the clash as a failed install, on the rule in MKT-35504.
  - 7. A reader who takes one out sees the other stay, on the rule in MKT-35502.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the page; states: two installs at once.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-35500.
- **Acceptance:**
  - [ ] Both land.
  - [ ] Nothing wiped.
  - [ ] Line shown.
  - [ ] Files kept.
  - [ ] Removing one keeps the other.
- **Test plan:** unit (clash path), manual script (install two items at the same moment).
- **Sources:** our design.
- **Baseline:** no rule covers two people installing at once at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-35503 A shared page a reader installs into after losing access

- **Parent / sub-features:** child of MKT-35500, children MKT-35503.1 (the lost access), MKT-35503.2 (the reader), MKT-35503.3 (limits)
- **What it does:** Says plainly when a reader no longer has the page open to them, and never installs into a page they cannot see.
- **Rules and edge cases:**
  - 1. A reader without access sees one plain line, on the rule in MKT-9300.
  - 2. The app never installs into a page the reader cannot see, on the rule in MKT-35504.
  - 3. A reader who sees it can pick another page of their own, on the rule in MKT-35503.
  - 4. The app never changes the item's own files for the refusal, on the rule in MKT-35503.
  - 5. A reader who looks sees their own pages to choose from, on the rule in MKT-35500.
  - 6. The app never counts the refusal as a lost purchase, on the rule in MKT-35504.
  - 7. A reader who gets access again sees the page in their list, on the rule in MKT-35503.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the install screen; states: page not open to them.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-35500.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Nothing installed.
  - [ ] Another page offered.
  - [ ] Files kept.
  - [ ] Access back works.
- **Test plan:** unit (access path), manual script (install into a page the reader lost).
- **Sources:** our design.
- **Baseline:** no rule covers installing after losing access to a page at commit 37105ab.
- **Arabic and RTL:** The line reads in the reader's own direction.

### MKT-35504 What an install into a shared page never changes

- **Parent / sub-features:** child of MKT-35500, children MKT-35504.1 (the limits), MKT-35504.2 (the reader), MKT-35504.3 (limits)
- **What it does:** Keeps an install one item added to a page, and never a change to the others' blocks, the item or the page's own settings.
- **Rules and edge cases:**
  - 1. An install never changes another person's own blocks, on the rule in MKT-35504.
  - 2. An install never changes the page's own settings, on the rule in MKT-35504.
  - 3. An install never changes the item's own files, on the rule in MKT-35504.
  - 4. An install never changes the listing's own price, on the rule in MKT-25600.
  - 5. An install never changes what a search finds about the item, on the rule in MKT-28900.
  - 6. An install never changes another reader's own library, on the rule in MKT-35504.
  - 7. An install never changes who can edit the page, on the rule in MKT-35504.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any install.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for listing data.
- **Dependencies:** MKT-35500.
- **Acceptance:**
  - [ ] Other blocks kept.
  - [ ] Page settings kept.
  - [ ] Files kept.
  - [ ] Price kept.
  - [ ] Editors kept.
- **Test plan:** unit (no stored change), manual script (install into a shared page and compare it).
- **Sources:** our design.
- **Baseline:** no rule covers what an install into a shared page never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
