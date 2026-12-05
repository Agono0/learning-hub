# 07.143 Design marketplace: installing into a page someone else owns

**Status:** reachable - `packages/core/src/online/index.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Page ownership is DSG-3100 and installing an item is MKT-9300. A page lock is DSG-13800 and the item's page is MKT-9100.

### MKT-14300 An install into a page another person owns

- **Parent / sub-features:** child of MKT-9300, children MKT-14300.1 (the install), MKT-14300.2 (the page), MKT-14300.3 (limits)
- **What it does:** Keeps an install honest when the user can read a page that belongs to someone else.
- **Rules and edge cases:**
  - 1. An install into a page another person owns is refused and the app never adds the item to that page.
  - 2. The app shows one short line saying the page belongs to someone else and the app never shows a code.
  - 3. The app never asks the owner to approve the install on the user's behalf.
  - 4. The app never offers an install control on a page the user cannot edit, on the rule in DSG-3100.
  - 5. A user who installs the item into a page of their own gets it at once and the app never waits for an owner.
  - 6. The app never copies the other person's page to make room for the item.
  - 7. The app never shows a line after a refused install beyond the one line.
- **Data:** none beyond the page's owner.
- **API and events:** POST `/api/pages/:id/items` refuses a page the caller does not own with a plain error.
- **UI:** the item's page and the page body; states: own page, another person's page, refused.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`, web handler for page items (path unknown at 37105ab).
- **Dependencies:** MKT-9300, DSG-3100.
- **Acceptance:**
  - [ ] Refused on another's page.
  - [ ] One short line.
  - [ ] No approval asked.
  - [ ] No install control shown.
  - [ ] Own page installs at once.
- **Test plan:** handler test (install into a page the caller does not own), copy review, manual script (open a shared page, try to install).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/online/index.ts` holds the item shape at commit 37105ab and no rule covers an install into a page another person owns.
- **Arabic and RTL:** The line is translated and sits at the page's own edge.

### MKT-14301 An install into a page that is locked

- **Parent / sub-features:** child of MKT-14300, children MKT-14301.1 (the lock), MKT-14301.2 (the words), MKT-14301.3 (limits)
- **What it does:** Keeps a locked page locked when a user tries to add an item to it.
- **Rules and edge cases:**
  - 1. An install into a locked page is refused and the app never adds the item to it, on the rule in DSG-13800.
  - 2. The app shows one short line saying the page is locked and the app never unlocks the page.
  - 3. The app never asks the user to unlock the page in the same step.
  - 4. A user who unlocks the page and installs again gets the item and the app never keeps a pending install.
  - 5. The app never adds the item to another page in place of the locked one.
  - 6. The app never shows a line after a refused install beyond the one line.
  - 7. The app never installs into a page whose lock the user cannot see.
- **Data:** pages.locked read before an install.
- **API and events:** POST `/api/pages/:id/items` refuses a locked page with a plain error.
- **UI:** the page body; states: locked, unlocked then installed.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** MKT-14300, DSG-13800.
- **Acceptance:**
  - [ ] Refused on a locked page.
  - [ ] One short line.
  - [ ] Page stays locked.
  - [ ] Install works after an unlock.
  - [ ] Nothing added elsewhere.
- **Test plan:** handler test (install into a locked page), manual script (lock a page, try to install).
- **Sources:** our design.
- **Baseline:** `[ ]` no lock check exists on the install path at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-14302 An install on a page shared with a reader

- **Parent / sub-features:** child of MKT-14300, children MKT-14302.1 (the reader), MKT-14302.2 (the item), MKT-14302.3 (limits)
- **What it does:** Keeps a reader of a shared page from seeing a half finished install or being asked to install anything.
- **Rules and edge cases:**
  - 1. A reader of a shared page sees an item that was installed and the app never shows one that is still being added.
  - 2. The app never shows an install control to a reader, on the rule in MKT-14300.
  - 3. The app never tells a reader that a page changed and never shows a line about an item.
  - 4. A reader who opens the page while the owner installs sees the page as it stood and the app never shows a broken block.
  - 5. The app never asks a reader to sign in to see an installed item.
  - 6. The app never counts a reader's view as an install, on the rule in MKT-13201.
  - 7. The app never shows a line about the page being shared.
- **Data:** none.
- **API and events:** none.
- **UI:** the shared page; states: item shown, install in progress.
- **Repo placement:** core marketplace module, web page canvas route (path unknown).
- **Dependencies:** MKT-14300, MKT-13201.
- **Acceptance:**
  - [ ] Only finished items shown.
  - [ ] No install control for a reader.
  - [ ] No broken block.
  - [ ] No sign in asked.
  - [ ] View is not an install.
- **Test plan:** UI (open a shared page during an install), manual script (install an item while a reader has the page open).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a reader of a shared page at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-14303 An install into a page that was deleted meanwhile

- **Parent / sub-features:** child of MKT-14300, children MKT-14303.1 (the page), MKT-14303.2 (the words), MKT-14303.3 (limits)
- **What it does:** Tells a user plainly when the page they meant to install into is gone.
- **Rules and edge cases:**
  - 1. An install into a page that was deleted meanwhile is refused and the app never makes a new page in its place.
  - 2. The app shows one short line saying the page is gone and the app never shows a code.
  - 3. The app never adds the item to another page and never asks which page to use.
  - 4. A user who makes a new page and installs again gets the item and the app never keeps the failed install.
  - 5. The app never shows the item as installed anywhere after a refusal.
  - 6. The app never counts a refused install as an install, on the rule in MKT-13201.
  - 7. The app never shows a line after a refusal beyond the one line.
- **Data:** none.
- **API and events:** POST `/api/pages/:id/items` returns a plain error when the page is gone.
- **UI:** the item's page; states: page gone, new page installs.
- **Repo placement:** core marketplace module, web handler for page items (path unknown).
- **Dependencies:** MKT-14300, MKT-13201.
- **Acceptance:**
  - [ ] Refused.
  - [ ] One short line.
  - [ ] No page created.
  - [ ] Not counted as an install.
  - [ ] Works on a new page.
- **Test plan:** handler test (install into a deleted page), manual script (delete a page in another window, then install).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a page deleted during an install at commit 37105ab.
- **Arabic and RTL:** The line is translated.

### MKT-14304 What an install into another's page never does

- **Parent / sub-features:** child of MKT-14300, children MKT-14304.1 (no ask), MKT-14304.2 (no report), MKT-14304.3 (limits)
- **What it does:** Keeps an install from turning into a request to another person or a change to their page.
- **Rules and edge cases:**
  - 1. The app never sends a request to the owner of a page and never asks them to approve an install.
  - 2. The app never changes another person's page in any way.
  - 3. The app never tells the owner that a user tried to install on their page.
  - 4. The app never reports a refused install and never counts refusals.
  - 5. The app never shows another person's page name in anything the user sees outside the page.
  - 6. The app never keeps a refused install and never retries it on its own.
  - 7. The help states in one sentence that an item can only be installed into a page the user owns.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** MKT-14300.
- **Acceptance:**
  - [ ] No request sent.
  - [ ] Other page unchanged.
  - [ ] Owner not told.
  - [ ] Nothing reported.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no notification path exists for an install, manual script (try an install on a shared page).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers an install into another person's page at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
