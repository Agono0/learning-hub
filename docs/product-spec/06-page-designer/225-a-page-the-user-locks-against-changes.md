# 06.225 Page designer: a page the user locks against changes

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A block the user locks in place is DSG-15000, a page's own history is DSG-4300, and blocks are stored through `packages/db/src/repos/canvas.ts`.

### DSG-22500 A page the user locks against changes

- **Parent / sub-features:** child of DSG-15000, children DSG-22500.1 (the lock), DSG-22500.2 (the reader), DSG-22500.3 (limits)
- **What it does:** Stops a page's own blocks from being changed, and never stops a reader from reading it.
- **Rules and edge cases:**
  - 1. A locked page takes no change from anyone and the app never applies one to it, on the rule in DSG-15001.
  - 2. A reader reads a locked page as any other and the app never shows it as a page they cannot open.
  - 3. The app never locks a page's own blocks one at a time and keeps the lock on the page itself, on the rule in DSG-15004.
  - 4. The lock belongs to the page and the app never shows it to a guest as a fault, on the rule in DSG-18100.
  - 5. The app never changes a page's own title through a lock and keeps it as the owner typed it.
  - 6. A change the owner tries on a locked page is refused and the app says so once.
  - 7. The app never counts a lock as a change in the page's own history, on the rule in DSG-4300.
- **Data:** the page's own lock.
- **API and events:** none.
- **UI:** the page; states: open to change, locked.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own lock.
- **Dependencies:** DSG-15000.
- **Acceptance:**
  - [ ] Changes refused.
  - [ ] Reading allowed.
  - [ ] Lock on the page.
  - [ ] Said once.
  - [ ] Nothing in history.
- **Test plan:** unit (lock refuses a write), manual script (lock a page and try to change a block).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the page at commit 37105ab and no rule covers a page locked against changes.
- **Arabic and RTL:** Direction independent.

### DSG-22501 A comment on a locked page

- **Parent / sub-features:** child of DSG-22500, children DSG-22501.1 (the comment), DSG-22501.2 (the reader), DSG-22501.3 (limits)
- **What it does:** Lets readers comment on a locked page, and never treats a comment as a change to the page.
- **Rules and edge cases:**
  - 1. A reader can add a comment to a locked page and the app never refuses it for the lock, on the rule in DSG-4400.
  - 2. The app never applies a comment to the page's own blocks.
  - 3. A comment on a block the owner removes while the page is locked keeps its own place and the app never shows it against another block, on the rule in DSG-16900.
  - 4. The app never counts a comment as a change in the page's own history, on the rule in DSG-4300.
  - 5. A reader who comments sees the comment at once and the app never makes them reload.
  - 6. The app never shows the comment to a guest, on the rule in DSG-18100.
  - 7. The app never locks the comments with the page.
- **Data:** the page's own comments.
- **API and events:** none.
- **UI:** the page; states: comment on a locked page.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the comments.
- **Dependencies:** DSG-22500.
- **Acceptance:**
  - [ ] Comments allowed.
  - [ ] Blocks untouched.
  - [ ] Comment keeps its place.
  - [ ] Not in history.
  - [ ] Guest does not see it.
- **Test plan:** unit (comment on a locked page), manual script (comment on a locked page and read it).
- **Sources:** our design.
- **Baseline:** no rule covers a comment on a locked page at commit 37105ab.
- **Arabic and RTL:** The comment follows the reader's own direction.

### DSG-22502 Unlocking a page

- **Parent / sub-features:** child of DSG-22500, children DSG-22502.1 (the unlock), DSG-22502.2 (the owner), DSG-22502.3 (limits)
- **What it does:** Puts a page back open to change in one step, and never loses a change made while it was locked.
- **Rules and edge cases:**
  - 1. One control unlocks the page and the app never asks the owner to confirm.
  - 2. A change someone tried while the page was locked is not applied by unlocking and the app never replays it, on the rule in DSG-5700.
  - 3. The app never keeps the refused change as a draft for the owner.
  - 4. The page's own blocks are exactly as they were and the app never reorders them, on the rule in DSG-22500.
  - 5. A reader reading the page when it unlocks sees it as it was until they reload.
  - 6. The app never shows the unlock to anyone but the owner.
  - 7. The app never counts the unlock as a change in the page's own history, on the rule in DSG-4300.
- **Data:** the page's own lock.
- **API and events:** none.
- **UI:** the page; states: locked, open.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own lock.
- **Dependencies:** DSG-22500.
- **Acceptance:**
  - [ ] One step.
  - [ ] Nothing replayed.
  - [ ] Blocks as they were.
  - [ ] Reader steady.
  - [ ] Only the owner sees it.
- **Test plan:** unit (unlock), manual script (lock a page, try a change, unlock, try again).
- **Sources:** our design.
- **Baseline:** no rule covers unlocking a page at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-22503 A page locked while a reader is on it

- **Parent / sub-features:** child of DSG-22500, children DSG-22503.1 (the reader), DSG-22503.2 (the page), DSG-22503.3 (limits)
- **What it does:** Keeps a reader's own place when a page is locked under them, and never loses the words they were typing.
- **Rules and edge cases:**
  - 1. A reader who is typing when the page is locked sees the page as it was and the app never takes their words away.
  - 2. The app never saves a change the reader makes after the lock.
  - 3. The app says once that the page is locked and never repeats the line.
  - 4. A reader who reloads sees the page locked.
  - 5. The app never counts the reader's own typing as a change to the page, on the rule in DSG-22500.
  - 6. A reader's own place on the page is kept through the lock.
  - 7. The app never shows the reader the owner's own name beside the line.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: locked under the reader.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own lock.
- **Dependencies:** DSG-22500.
- **Acceptance:**
  - [ ] Words kept.
  - [ ] Nothing saved.
  - [ ] Said once.
  - [ ] Place kept.
  - [ ] No owner name.
- **Test plan:** unit (write refused after a lock), manual script (lock a page while another window is typing).
- **Sources:** our design.
- **Baseline:** no rule covers a page locked while a reader is on it at commit 37105ab.
- **Arabic and RTL:** The line follows the reader's own direction.

### DSG-22504 What a page lock never changes

- **Parent / sub-features:** child of DSG-22500, children DSG-22504.1 (the limits), DSG-22504.2 (the reader), DSG-22504.3 (limits)
- **What it does:** Keeps a lock a rule about changing a page, and never a change to what the page says or who reads it.
- **Rules and edge cases:**
  - 1. A lock never changes a page's own blocks, their order, or their text.
  - 2. A lock never changes a page's own address, on the rule in DSG-10103.
  - 3. A lock never stops a page being read by a guest, on the rule in DSG-18100.
  - 4. A lock never stops a page being printed or copied, on the rule in DSG-20104.
  - 5. A lock never changes a page's own count of words, on the rule in DSG-16104.
  - 6. A lock never changes a search inside the page, on the rule in DSG-21101.
  - 7. A lock never changes a block's own lock, on the rule in DSG-15004.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any lock.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page and the blocks.
- **Dependencies:** DSG-22500.
- **Acceptance:**
  - [ ] Content untouched.
  - [ ] Address unchanged.
  - [ ] Reading allowed.
  - [ ] Print and copy work.
  - [ ] Block locks kept.
- **Test plan:** unit (no stored change), manual script (lock a page and print it).
- **Sources:** our design.
- **Baseline:** no rule covers what a page lock never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
