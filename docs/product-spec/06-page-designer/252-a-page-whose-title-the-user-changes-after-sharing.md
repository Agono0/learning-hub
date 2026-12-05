# 06.252 Page designer: a page whose own title the user changes after sharing

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A page's own share link is DSG-18100, the check before sharing is DSG-4500, and a page's own record is stored through `packages/db/src/repos/canvas.ts`.

### DSG-25200 A page whose own title the user changes after sharing

- **Parent / sub-features:** child of DSG-18100, children DSG-25200.1 (the title), DSG-25200.2 (the user), DSG-25200.3 (limits)
- **What it does:** Lets a user rename a page a guest already has a link to, and never breaks the link or the guest's own place.
- **Rules and edge cases:**
  - 1. A renamed page keeps the link the user already shared, on the rule in DSG-18100.
  - 2. The app never makes a new link because a title changed, on the rule in DSG-25201.
  - 3. A guest who opens the old link sees the new title, on the rule in DSG-25200.
  - 4. The app never changes the page's own blocks through a rename, on the rule in DSG-9200.
  - 5. A user who renames a page they never shared sees the new title everywhere it shows, on the rule in DSG-25204.
  - 6. The app never tells a guest that the page was renamed, on the rule in DSG-25202.
  - 7. A renamed page keeps its own place in the user's own list, on the rule in DSG-25203.
- **Data:** the page's own title.
- **API and events:** none.
- **UI:** the page; states: renamed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own title.
- **Dependencies:** DSG-18100.
- **Acceptance:**
  - [ ] Link kept.
  - [ ] New title on the old link.
  - [ ] Blocks untouched.
  - [ ] No notice to guests.
  - [ ] Place kept.
- **Test plan:** unit (title change), manual script (rename a page with an open guest link).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds a page's own title at commit 37105ab and no rule covers a rename after sharing.
- **Arabic and RTL:** The title follows the page's own direction.

### DSG-25201 A link that outlives two renames

- **Parent / sub-features:** child of DSG-25200, children DSG-25201.1 (the link), DSG-25201.2 (the user), DSG-25201.3 (limits)
- **What it does:** Keeps one page's own link working through any number of renames and never points an old link at a different page.
- **Rules and edge cases:**
  - 1. A link keeps working through two renames, on the rule in DSG-25200.
  - 2. The app never points an old link at another page the user made, on the rule in DSG-18100.
  - 3. A user who shares the link again after a rename shares the same link, on the rule in DSG-25200.
  - 4. The app never reuses a link of a page the user deleted, on the rule in DSG-18100.
  - 5. A link opened after a rename shows the page's own current title and blocks, on the rule in DSG-25200.
  - 6. The app never counts a rename as a new share, on the rule in DSG-25204.
  - 7. A link the user turned off stays off through a rename, on the rule in DSG-18100.
- **Data:** the page's own title and link.
- **API and events:** none.
- **UI:** the page; states: renamed twice.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own title.
- **Dependencies:** DSG-25200.
- **Acceptance:**
  - [ ] Link works.
  - [ ] No other page behind it.
  - [ ] Same link shared.
  - [ ] Current page shown.
  - [ ] Off stays off.
- **Test plan:** unit (link stability), manual script (rename a page twice and open the first link).
- **Sources:** our design.
- **Baseline:** no rule covers a link that outlives two renames at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-25202 A reader who saved the old title

- **Parent / sub-features:** child of DSG-25200, children DSG-25202.1 (the save), DSG-25202.2 (the user), DSG-25202.3 (limits)
- **What it does:** Keeps a reader's own saved copy under the title it had when they saved it, and never rewrites their own copy.
- **Rules and edge cases:**
  - 1. A reader who saved a page keeps the title it had when they saved it, on the rule in DSG-21304.
  - 2. The app never rewrites a reader's own saved copy because the page was renamed, on the rule in DSG-25204.
  - 3. A reader who opens the saved copy sees the old title with the page's own current blocks, on the rule in DSG-25200.
  - 4. The app never tells the reader the title changed, on the rule in DSG-25200.
  - 5. A reader who saves again after a rename keeps the new title, on the rule in DSG-21304.
  - 6. The app never merges a saved copy with the page itself, on the rule in DSG-9400.
  - 7. A saved copy of a page the user turned off still opens as the reader saved it, on the rule in DSG-18100.
- **Data:** the page's own title.
- **API and events:** none.
- **UI:** the page; states: saved copy.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own title.
- **Dependencies:** DSG-25200.
- **Acceptance:**
  - [ ] Old title kept.
  - [ ] Copy not rewritten.
  - [ ] Blocks current.
  - [ ] No notice.
  - [ ] New save has the new title.
- **Test plan:** unit (saved copy), manual script (save a page and rename it).
- **Sources:** our design.
- **Baseline:** no rule covers a reader who saved the old title at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-25203 A rename the user undoes

- **Parent / sub-features:** child of DSG-25200, children DSG-25203.1 (the undo), DSG-25203.2 (the user), DSG-25203.3 (limits)
- **What it does:** Puts a page's own earlier title back and never leaves two titles on the page at once.
- **Rules and edge cases:**
  - 1. An undone rename puts the earlier title back, on the rule in DSG-25200.
  - 2. The app never keeps both titles on the page, on the rule in DSG-25204.
  - 3. A user who undoes a rename keeps the page's own blocks as they were, on the rule in DSG-9200.
  - 4. The app never changes the page's own link through an undo, on the rule in DSG-25201.
  - 5. An undone rename leaves one entry in the page's own history, on the rule in DSG-4300.
  - 6. The app never shows a line about the undo, on the rule in DSG-25200.
  - 7. A user who undoes a rename after sharing shows guests the earlier title, on the rule in DSG-25200.
- **Data:** the page's own title.
- **API and events:** none.
- **UI:** the page; states: rename undone.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own title.
- **Dependencies:** DSG-25200.
- **Acceptance:**
  - [ ] Earlier title back.
  - [ ] One title only.
  - [ ] Blocks untouched.
  - [ ] Link unchanged.
  - [ ] Guests see it.
- **Test plan:** unit (undo path), manual script (rename a page and undo).
- **Sources:** our design.
- **Baseline:** no rule covers a rename the user undoes at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-25204 What a rename never changes

- **Parent / sub-features:** child of DSG-25200, children DSG-25204.1 (the limits), DSG-25204.2 (the user), DSG-25204.3 (limits)
- **What it does:** Keeps a rename a change to the page's own name, and never a change to its blocks, its link, or anyone's own saved copy.
- **Rules and edge cases:**
  - 1. A rename never changes a block's own text, on the rule in DSG-9200.
  - 2. A rename never changes the page's own link, on the rule in DSG-25201.
  - 3. A rename never changes the page's own share settings, on the rule in DSG-18100.
  - 4. A rename never changes a reader's own saved copy, on the rule in DSG-25202.
  - 5. A rename never changes the page's own count of words, on the rule in DSG-16104.
  - 6. A rename never changes the page's own place in the user's list, on the rule in DSG-25203.
  - 7. A rename never changes what the check before sharing found, on the rule in DSG-4500.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any rename.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own title.
- **Dependencies:** DSG-25200.
- **Acceptance:**
  - [ ] Blocks untouched.
  - [ ] Link untouched.
  - [ ] Share settings kept.
  - [ ] Copies untouched.
  - [ ] Place kept.
- **Test plan:** unit (no stored change beyond the title), manual script (rename a shared page and read the guest view).
- **Sources:** our design.
- **Baseline:** no rule covers what a rename never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
