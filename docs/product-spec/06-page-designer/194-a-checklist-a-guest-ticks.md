# 06.194 Page designer: a checklist a guest ticks

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A checklist inside a block is 06.97 and the three access states are DSG-4200. Checklist state is stored through `packages/db/src/repos/canvas.ts`.

### DSG-19400 A checklist a guest ticks

- **Parent / sub-features:** child of DSG-4200, children DSG-19400.1 (the box), DSG-19400.2 (the guest), DSG-19400.3 (limits)
- **What it does:** Keeps a guest's tick on a checklist while the page's own text stays as its owner wrote it.
- **Rules and edge cases:**
  - 1. A guest with read access ticks a box and the app never changes the checklist's own items.
  - 2. The app keeps the guest's own ticks on their own device and the app never shows them to the owner as theirs.
  - 3. The app never adds or removes an item for a tick.
  - 4. The app never shows a line about a tick.
  - 5. The app keeps the page's own history free of ticks, on the rule in DSG-2200.
  - 6. The app keeps a tick where the guest left it when they come back.
  - 7. A guest whose access ends keeps no ticks and the app never shows them again.
- **Data:** the guest's own ticks.
- **API and events:** none.
- **UI:** the checklist block; states: ticked, unticked.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-4200, DSG-2200.
- **Acceptance:**
  - [ ] Tick allowed.
  - [ ] Items unchanged.
  - [ ] Ticks kept on the device.
  - [ ] No history entry.
  - [ ] Ticks gone after access ends.
- **Test plan:** unit (guest tick), manual script (tick a box as a guest and reload).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds block state at commit 37105ab and no rule covers a guest ticking a checklist.
- **Arabic and RTL:** The checklist follows the page's own direction.

### DSG-19401 A checklist two guests tick

- **Parent / sub-features:** child of DSG-19400, children DSG-19401.1 (the guests), DSG-19401.2 (the list), DSG-19401.3 (limits)
- **What it does:** Keeps two guests' ticks apart on one page.
- **Rules and edge cases:**
  - 1. Two guests' ticks stay apart and the app never shows one guest's tick to the other.
  - 2. The app keeps each guest's own count of ticked boxes.
  - 3. The app never merges the two sets of ticks.
  - 4. The app never shows a line about another guest.
  - 5. The app keeps the checklist's own items in their own order.
  - 6. The app never tells the owner which guest ticked what.
  - 7. A guest who ticks a box the other already ticked sees only their own tick.
- **Data:** each guest's own ticks.
- **API and events:** none.
- **UI:** the checklist block; states: two guests.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-19400.
- **Acceptance:**
  - [ ] Ticks apart.
  - [ ] Own counts.
  - [ ] No merge.
  - [ ] Item order kept.
  - [ ] Owner not told.
- **Test plan:** unit (two guests' ticks), manual script (tick boxes as two guests on one page).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers two guests on one checklist at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-19402 A checklist whose items the owner changes

- **Parent / sub-features:** child of DSG-19400, children DSG-19402.1 (the change), DSG-19402.2 (the ticks), DSG-19402.3 (limits)
- **What it does:** Keeps a guest's ticks right when the owner adds or removes items.
- **Rules and edge cases:**
  - 1. An item the owner removes takes its tick with it and the app never leaves a tick on nothing.
  - 2. An item the owner adds arrives unticked and the app never marks it for a guest.
  - 3. The app keeps a guest's ticks on the items that stay.
  - 4. The app never shows a line about a changed list.
  - 5. The app keeps the list's own order after a change.
  - 6. The app never tells a guest who changed the list.
  - 7. A guest whose ticks were lost by a change sees the boxes unticked and the app never shows them as errors.
- **Data:** the guest's own ticks.
- **API and events:** none.
- **UI:** the checklist block; states: items changed.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-19400.
- **Acceptance:**
  - [ ] No tick on nothing.
  - [ ] New item unticked.
  - [ ] Other ticks kept.
  - [ ] Order kept.
  - [ ] No errors shown.
- **Test plan:** unit (tick after an item change), manual script (tick boxes as a guest, then change the list).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers an owner changing items under a guest's ticks at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-19403 A guest who ticks every box

- **Parent / sub-features:** child of DSG-19400, children DSG-19403.1 (the last box), DSG-19403.2 (the page), DSG-19403.3 (limits)
- **What it does:** Keeps a full checklist from changing the page or telling anyone.
- **Rules and edge cases:**
  - 1. A guest who ticks every box leaves the page as it was and the app never marks the page as finished.
  - 2. The app never shows the owner that a guest finished the list.
  - 3. The app never adds a line to the page for a full list.
  - 4. The app keeps each box's own tick as the guest set it.
  - 5. The app never archives the page for a full checklist, on the rule in DSG-9600.
  - 6. The app never counts a tick as a comment, on the rule in DSG-2100.
  - 7. A guest who unticks a box finds the page still as it was.
- **Data:** the guest's own ticks.
- **API and events:** none.
- **UI:** the checklist block; states: all ticked.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-19400, DSG-9600.
- **Acceptance:**
  - [ ] Page unchanged.
  - [ ] Owner not told.
  - [ ] No line added.
  - [ ] Ticks kept.
  - [ ] Unticking works.
- **Test plan:** unit (full checklist), manual script (tick every box as a guest).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a guest ticking every box at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-19404 What a guest's tick never does

- **Parent / sub-features:** child of DSG-19400, children DSG-19404.1 (no edit), DSG-19404.2 (no report), DSG-19404.3 (limits)
- **What it does:** Keeps a tick from editing the page, reporting the guest or reaching the owner.
- **Rules and edge cases:**
  - 1. A guest's tick never edits the page's own text or its items.
  - 2. The app never shows a guest's ticks to the owner as the owner's own.
  - 3. The app never reports which boxes a guest ticked.
  - 4. The app never sends a guest's ticks to another service.
  - 5. The app never turns a tick into a comment or a note, on the rule in DSG-18000.
  - 6. The app never blocks a guest from ticking for having no account.
  - 7. The help states in one sentence that a guest's ticks stay on the guest's own device.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** DSG-19400, DSG-18000.
- **Acceptance:**
  - [ ] Text unchanged.
  - [ ] Ticks not shown as the owner's.
  - [ ] Nothing reported.
  - [ ] No note made.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (tick a box as a guest and read the help).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a guest's tick may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
