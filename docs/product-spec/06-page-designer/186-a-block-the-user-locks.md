# 06.186 Page designer: a block the user locks

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A page locked against edits is DSG-13802 and one block that will not draw is DSG-7300. Block state is stored through `packages/db/src/repos/canvas.ts`.

### DSG-18600 A block the user locks

- **Parent / sub-features:** child of DSG-13802, children DSG-18600.1 (the lock), DSG-18600.2 (the block), DSG-18600.3 (limits)
- **What it does:** Keeps one block from being changed while the rest of the page stays editable.
- **Rules and edge cases:**
  - 1. A locked block keeps its own text and the app never changes it from the page.
  - 2. The app shows the block as locked in one place on its own frame and the app never covers the text.
  - 3. The app keeps the page's other blocks editable.
  - 4. The app never locks a block without the user asking, on the rule in DSG-13802.
  - 5. The app never shows a line about a lock on the page.
  - 6. The app keeps a locked block's own place when blocks around it move.
  - 7. A locked block still prints and still shows to a guest on the same rules.
- **Data:** the block and its own lock.
- **API and events:** none.
- **UI:** the page screen; states: locked, unlocked.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-13802, DSG-7300.
- **Acceptance:**
  - [ ] Text kept.
  - [ ] Lock mark on the frame.
  - [ ] Other blocks editable.
  - [ ] Only by the user.
  - [ ] Place kept.
- **Test plan:** unit (block lock), manual script (lock a block and try to type in it).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds block state at commit 37105ab and no rule covers a locked block.
- **Arabic and RTL:** The lock mark sits at the block's own side.

### DSG-18601 A locked block that a guest tries to edit

- **Parent / sub-features:** child of DSG-18600, children DSG-18601.1 (the guest), DSG-18601.2 (the block), DSG-18601.3 (limits)
- **What it does:** Keeps a guest from changing a locked block and from learning why.
- **Rules and edge cases:**
  - 1. A guest who tries to edit a locked block finds it unchanged and the app never shows a reason.
  - 2. The app never shows the guest a lock mark the owner set, on the rule in DSG-4200.
  - 3. The app keeps the guest's own edit out of the page's history, on the rule in DSG-2200.
  - 4. The app keeps the guest able to edit the page's other blocks where they may.
  - 5. The app never tells the owner that a guest tried to edit a locked block.
  - 6. The app never shows a line about access on the block.
  - 7. A guest whose access ends cannot try again.
- **Data:** none.
- **API and events:** none.
- **UI:** the page screen; states: guest, locked block.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-18600, DSG-4200, DSG-2200.
- **Acceptance:**
  - [ ] Block unchanged.
  - [ ] No reason shown.
  - [ ] No history entry.
  - [ ] Other blocks editable.
  - [ ] Owner not told.
- **Test plan:** unit (guest edit on a locked block), manual script (open a page as a guest and try to edit a locked block).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a guest on a locked block at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-18602 Unlocking a block after a change

- **Parent / sub-features:** child of DSG-18600, children DSG-18602.1 (the unlock), DSG-18602.2 (the change), DSG-18602.3 (limits)
- **What it does:** Keeps a block's own text right when it is unlocked after the page changed around it.
- **Rules and edge cases:**
  - 1. An unlocked block keeps its own text as it was under the lock and the app never resets it.
  - 2. The app keeps the block's own place on the page.
  - 3. The app never undoes a change made while the block was locked.
  - 4. The app records the unlock in the page's history once, on the rule in DSG-2200.
  - 5. The app never shows a line after an unlock.
  - 6. The app keeps a locked block's own comments, on the rule in DSG-18000.
  - 7. A block unlocked twice keeps one history entry for each unlock.
- **Data:** the block and its own lock.
- **API and events:** none.
- **UI:** the page screen; states: unlocked.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-18600, DSG-2200, DSG-18000.
- **Acceptance:**
  - [ ] Text kept.
  - [ ] Place kept.
  - [ ] No change undone.
  - [ ] One history entry per unlock.
  - [ ] Comments kept.
- **Test plan:** unit (unlock), manual script (lock a block, edit the page, then unlock).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers unlocking a block after a change at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-18603 A locked block inside a locked page

- **Parent / sub-features:** child of DSG-18600, children DSG-18603.1 (the page), DSG-18603.2 (the block), DSG-18603.3 (limits)
- **What it does:** Keeps a page's own lock and a block's lock from fighting each other.
- **Rules and edge cases:**
  - 1. A locked block on a locked page stays locked and the app never shows two lock marks on one block, on the rule in DSG-13802.
  - 2. Unlocking the page leaves the block's own lock as it was.
  - 3. The app never unlocks a block because its page was unlocked.
  - 4. The app keeps the page's own lock mark in its own place.
  - 5. The app never shows a line about two locks.
  - 6. The app keeps the block's own text through both locks.
  - 7. A page locked again after an unlock keeps the block's own lock.
- **Data:** the block and the page.
- **API and events:** none.
- **UI:** the page screen; states: page locked, block locked.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-18600, DSG-13802.
- **Acceptance:**
  - [ ] One lock mark.
  - [ ] Page unlock leaves the block.
  - [ ] Page lock mark kept.
  - [ ] Text kept.
  - [ ] Lock survives a page relock.
- **Test plan:** unit (two locks), manual script (lock a page and one block in it, then unlock the page).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a locked block on a locked page at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-18604 What a locked block never does

- **Parent / sub-features:** child of DSG-18600, children DSG-18604.1 (no hide), DSG-18604.2 (no report), DSG-18604.3 (limits)
- **What it does:** Keeps a lock from hiding a block, blocking a reader or reporting the user.
- **Rules and edge cases:**
  - 1. A locked block is never hidden from the page or from a guest who may read it.
  - 2. The app never blocks a reader from copying a locked block's text where copying is allowed.
  - 3. The app never reports which blocks a user locks.
  - 4. The app never locks every block of a page at once on its own.
  - 5. The app never shows a locked block differently to a search over the page, on the rule in DSG-12000.
  - 6. The app never counts a lock as a change to the block's text.
  - 7. The help states in one sentence that a lock stops edits and nothing else.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** DSG-18600, DSG-12000.
- **Acceptance:**
  - [ ] Block still shown.
  - [ ] Copying allowed.
  - [ ] Nothing reported.
  - [ ] No bulk lock.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (lock a block and read the help).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a locked block may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
