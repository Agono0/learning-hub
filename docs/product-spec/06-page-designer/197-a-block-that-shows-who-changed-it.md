# 06.197 Page designer: a block that shows who changed it last

**Status:** reachable - `apps/web/src/lib/query-keys.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Blocks and their history are stored through `packages/db/src/repos/canvas.ts`. What the history records is DSG-2200 and the access states are DSG-4200.

### DSG-19700 A block that shows who changed it last

- **Parent / sub-features:** child of DSG-2200, children DSG-19700.1 (the person), DSG-19700.2 (the reader), DSG-19700.3 (limits)
- **What it does:** Names the person who made the last change to a block, in the block's own menu, without showing that line to a reader who may not see it.
- **Rules and edge cases:**
  - 1. The block's menu names the person who made the last change and the app never names a person who only opened the page.
  - 2. The name comes from the change the history already records, on the rule in DSG-2200, and the app never keeps a second copy of it on the block.
  - 3. A reader who may edit the page sees the name and a guest sees nothing about it, on the rule in DSG-4200.
  - 4. A block nobody has changed since it was added names the person who added it and the app never leaves the line empty.
  - 5. The line shows a name and a moment and the app never shows an account address.
  - 6. A person whose account was removed shows as the app's plain label for a removed account, on the rule in DSG-18300.
  - 7. The app never sends a notice about the line and never counts it as a change to the block.
- **Data:** the person and moment of the block's last change.
- **API and events:** none.
- **UI:** the block menu; states: editor, guest.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts` for blocks and their history.
- **Dependencies:** DSG-2200, DSG-4200.
- **Acceptance:**
  - [ ] Last editor named.
  - [ ] Guest sees nothing.
  - [ ] Added-by named.
  - [ ] No address shown.
  - [ ] Not counted as a change.
- **Test plan:** unit (last change lookup), manual script (change a block, then open its menu as an editor and as a guest).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds blocks and their history at commit 37105ab and no rule covers a line naming the last editor.
- **Arabic and RTL:** The name keeps its own direction inside the menu's own direction.

### DSG-19701 A block changed by two people in one day

- **Parent / sub-features:** child of DSG-19700, children DSG-19701.1 (the two people), DSG-19701.2 (the moment), DSG-19701.3 (limits)
- **What it does:** Shows only the last of several changes on a block, and leaves the others in the page's history where they belong.
- **Rules and edge cases:**
  - 1. Two people change a block in a day and the menu names only the second, and the app never lists both.
  - 2. The app keeps the first person's change in the page's history, on the rule in DSG-2200.
  - 3. The moment shown is the second change's own moment and the app never shows the day alone.
  - 4. A change the same person made twice names them once and the app never shows the count beside the name.
  - 5. A change that was undone keeps the name of the person who undid it, on the rule in DSG-2200.
  - 6. The app never compares the two changes in the menu and never shows a difference there.
  - 7. A block changed by a guest who may comment shows the commenter as the last change only if the comment changed the block, on the rule in DSG-18700.
- **Data:** the history entries for the block.
- **API and events:** none.
- **UI:** the block menu; states: one change, several.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts` for blocks and their history.
- **Dependencies:** DSG-19700, DSG-2200.
- **Acceptance:**
  - [ ] Last person only.
  - [ ] Earlier change kept in history.
  - [ ] Moment shown.
  - [ ] No count.
  - [ ] Undo names the undoing person.
- **Test plan:** unit (last entry picked), manual script (change one block twice as two people and open the menu).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers two people changing one block at commit 37105ab; the history is in `packages/db/src/repos/canvas.ts`.
- **Arabic and RTL:** Direction independent.

### DSG-19702 The person a block names when the editor is a guest

- **Parent / sub-features:** child of DSG-19700, children DSG-19702.1 (the guest), DSG-19702.2 (the owner), DSG-19702.3 (limits)
- **What it does:** Keeps a guest's own change out of the block's menu and out of the owner's view of who changed what.
- **Rules and edge cases:**
  - 1. A guest who may not edit never makes a change the block's menu could name, on the rule in DSG-4200.
  - 2. A guest's own tick or mark on a block never appears as a change, on the rule in DSG-19400.
  - 3. The owner's menu keeps naming the last editor and the app never names a guest there.
  - 4. The app never shows a guest the name of the last editor.
  - 5. A guest who is given edit access later is named from their own first change and the app never backfills the name into older changes.
  - 6. A guest whose access ends leaves no name behind and the app never keeps them in the menu.
  - 7. The app never shows a guest a line about who else is looking at the page, on the rule in DSG-18700.
- **Data:** the block's history entries and their people.
- **API and events:** none.
- **UI:** the block menu; states: owner, guest.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts` for blocks and their history.
- **Dependencies:** DSG-19700, DSG-4200.
- **Acceptance:**
  - [ ] Guest never named.
  - [ ] Ticks not changes.
  - [ ] Owner's name kept.
  - [ ] Guest sees no name.
  - [ ] Access end clears it.
- **Test plan:** unit (guest change filtered out), manual script (tick a checklist as a guest and open the block menu as the owner).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a guest and the block's last editor at commit 37105ab; the access states are in DSG-4200.
- **Arabic and RTL:** Direction independent.

### DSG-19703 A block whose last change came from another device

- **Parent / sub-features:** child of DSG-19700, children DSG-19703.1 (the device), DSG-19703.2 (the reader), DSG-19703.3 (limits)
- **What it does:** Names the person for a change made on their other device, and never names the device itself.
- **Rules and edge cases:**
  - 1. A change made on the same person's other device names the person and the app never names the device.
  - 2. The app never shows a device name, a place or an address beside the person.
  - 3. A change that arrived from a sync while the page was open shows in the menu after the page settles, and the app never shows it mid-edit.
  - 4. Two devices changing the same block keep one order in the history and the app never names the device that lost.
  - 5. The app never treats a sync as a change by the reader who is looking at the page.
  - 6. A block changed on a device with no connection names the person once the change reaches the page and the app never names them twice.
  - 7. The app never shows the moment in the device's own timezone and uses the reader's, on the rule in DSG-2200.
- **Data:** the history entry's person and moment.
- **API and events:** none.
- **UI:** the block menu; states: change from this device, change from another.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts` for blocks and their history; page cache in `apps/web/src/lib/query-keys.ts`.
- **Dependencies:** DSG-19700, DSG-2200.
- **Acceptance:**
  - [ ] Person named.
  - [ ] No device named.
  - [ ] Order kept.
  - [ ] Named once.
  - [ ] Reader's timezone.
- **Test plan:** unit (history entry from another device), manual script (change a block on two devices signed in as one person).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a change from another device at commit 37105ab; the history is in `packages/db/src/repos/canvas.ts`.
- **Arabic and RTL:** The moment follows the reader's own setting and the name keeps its own direction.

### DSG-19704 A block that hides who changed it

- **Parent / sub-features:** child of DSG-19700, children DSG-19704.1 (the hiding), DSG-19704.2 (the owner), DSG-19704.3 (limits)
- **What it does:** Keeps the last-editor line off a block the page's owner has hidden it on, without hiding the change from the page's history.
- **Rules and edge cases:**
  - 1. The owner turns the line off for one block and the app never shows it for that block again until they turn it back on.
  - 2. The app keeps the block's changes in the page's history while the line is off, on the rule in DSG-2200.
  - 3. The setting belongs to the block and the app never applies it to the page's other blocks.
  - 4. A guest never sees the line whatever the setting says.
  - 5. Turning the line back on shows the block's current last editor and the app never shows the ones from while it was off.
  - 6. The app never tells the reader who turned the line off.
  - 7. The setting survives a copy of the block to another page and the app never carries it to the page it was copied into, on the rule in DSG-9400.
- **Data:** the block's own setting.
- **API and events:** none.
- **UI:** the block settings; states: line on, line off.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts` for the block's settings.
- **Dependencies:** DSG-19700, DSG-2200.
- **Acceptance:**
  - [ ] Line off for one block.
  - [ ] History kept.
  - [ ] Other blocks unchanged.
  - [ ] Guest never sees it.
  - [ ] Setting copied with the block.
- **Test plan:** unit (setting per block), manual script (turn the line off and check the page's history).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers hiding the last-editor line at commit 37105ab; block settings are in `packages/db/src/repos/canvas.ts`.
- **Arabic and RTL:** Direction independent.
