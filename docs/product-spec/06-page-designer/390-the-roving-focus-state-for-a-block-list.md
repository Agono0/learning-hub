# 06.390 Page designer: the roving focus state for a block list

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Moving a block with the arrow keys is 06.116, the focus ring on a block is 06.200, and the state functions are `createRovingTabindexState`, `moveRovingIndex` and `handleRovingKey` in `packages/core/src/a11y/wcag.ts`.

### DSG-39000 A block list with no blocks

- **Parent / sub-features:** child of DSG-14500, children DSG-39000.1 (the empty state), DSG-39000.2 (the user), DSG-39000.3 (limits)
- **What it does:** Records that `createRovingTabindexState` on an empty list still returns `focusedIndex` 0, and sets the rule that no block is treated as focused when there are none.
- **Rules and edge cases:**
  - 1. An empty block list has no focused block, on the rule in DSG-14500.
  - 2. The app never reports index 0 as focused when no item sits there, on the rule in DSG-39004.
  - 3. A user who tabs into an empty list lands on the add control, on the rule in DSG-39000.
  - 4. The app never throws on an arrow key in an empty list, on the rule in DSG-39000.
  - 5. A user who adds the first block finds it focused, on the rule in DSG-39002.
  - 6. The app never keeps a stale index after the last block is deleted, on the rule in DSG-39004.
  - 7. A test creates the state from an empty list and finds nothing focused, on the rule in DSG-39001.
- **Data:** the list's own focused index.
- **API and events:** none.
- **UI:** the block list; states: empty.
- **Repo placement:** `packages/core/src/a11y/wcag.ts` for `createRovingTabindexState`.
- **Dependencies:** DSG-14500.
- **Acceptance:**
  - [ ] Nothing focused.
  - [ ] No false index.
  - [ ] Add control focused.
  - [ ] No throw.
  - [ ] First block focused on add.
- **Test plan:** unit (state from an empty list), manual script (delete every block and press arrow keys).
- **Sources:** `packages/core/src/a11y/wcag.ts`.
- **Baseline:** `[ ]` `packages/core/src/a11y/wcag.ts` clamps the start index to `Math.max(0, ...)` so an empty list reports 0 at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-39001 Every block in the list is disabled

- **Parent / sub-features:** child of DSG-39000, children DSG-39001.1 (the disabled run), DSG-39001.2 (the user), DSG-39001.3 (limits)
- **What it does:** Records that with all items disabled `first` returns index 0, `last` returns the state unchanged, and a looping `next` stops where it began, and sets a single rule that these three agree.
- **Rules and edge cases:**
  - 1. A list of only disabled blocks has no focus target, on the rule in DSG-14500.
  - 2. The app never lands on a disabled block with the Home key, on the rule in DSG-39004.
  - 3. A user who presses Home and End gets the same answer, on the rule in DSG-39001.
  - 4. The app never loops forever when every block is disabled, on the rule in DSG-39001.
  - 5. A user whose blocks are locked is told why nothing moves, on the rule in DSG-39002.
  - 6. The app never marks a disabled block as the tab stop, on the rule in DSG-39004.
  - 7. A test of Home, End and next on a disabled list finds one consistent result, on the rule in DSG-39000.
- **Data:** the list's own disabled flags.
- **API and events:** none.
- **UI:** the block list; states: all locked.
- **Repo placement:** `packages/core/src/a11y/wcag.ts` for `moveRovingIndex`.
- **Dependencies:** DSG-39000.
- **Acceptance:**
  - [ ] No target.
  - [ ] Home skips disabled.
  - [ ] Home and End agree.
  - [ ] No endless loop.
  - [ ] Reason shown.
- **Test plan:** unit (Home, End and next on a disabled list), manual script (lock every block and press Home).
- **Sources:** `packages/core/src/a11y/wcag.ts`.
- **Baseline:** `[ ]` `packages/core/src/a11y/wcag.ts` returns 0 for `first` and the same state for `last` when all are disabled at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-39002 A step that skips disabled blocks and wraps

- **Parent / sub-features:** child of DSG-39000, children DSG-39002.1 (the step), DSG-39002.2 (the user), DSG-39002.3 (limits)
- **What it does:** Records that `next` and `prev` skip disabled items and wrap when `loop` is true, and stop at the ends when it is false, and sets which of the two the block list uses.
- **Rules and edge cases:**
  - 1. The block list wraps from the last block to the first, on the rule in DSG-14500.
  - 2. The app never lands on a locked block while stepping, on the rule in DSG-39004.
  - 3. A user who steps past the end hears the wrap announced, on the rule in DSG-39002.
  - 4. The app never wraps in a list used as a toolbar that has an end, on the rule in DSG-39002.
  - 5. A user who steps back from the first block reaches the last, on the rule in DSG-39003.
  - 6. The app never skips an enabled block between two disabled ones, on the rule in DSG-39004.
  - 7. A test steps over two disabled blocks and finds the next enabled one, on the rule in DSG-39001.
- **Data:** the list's own loop flag.
- **API and events:** none.
- **UI:** the block list; states: wrapped.
- **Repo placement:** `packages/core/src/a11y/wcag.ts` for `moveRovingIndex`.
- **Dependencies:** DSG-39000.
- **Acceptance:**
  - [ ] Wraps.
  - [ ] Locked skipped.
  - [ ] Wrap announced.
  - [ ] Toolbars stop.
  - [ ] Back reaches the last.
- **Test plan:** unit (step over disabled with and without loop), manual script (step through a list with two locked blocks).
- **Sources:** `packages/core/src/a11y/wcag.ts`.
- **Baseline:** `[ ]` `packages/core/src/a11y/wcag.ts` defaults `loop` to true and skips disabled items at commit 37105ab.
- **Arabic and RTL:** Left and right swap in a right to left page, and a test covers it.

### DSG-39003 Arrow keys in a list with one direction

- **Parent / sub-features:** child of DSG-39000, children DSG-39003.1 (the orientation), DSG-39003.2 (the user), DSG-39003.3 (limits)
- **What it does:** Records that `handleRovingKey` handles left and right only for horizontal or both, up and down only for vertical or both, and always handles Home and End, and sets what the block list does with a key it leaves unhandled.
- **Rules and edge cases:**
  - 1. A vertical list leaves left and right keys unhandled, on the rule in DSG-14500.
  - 2. The app never swallows a key it does not use, on the rule in DSG-39004.
  - 3. A user who presses a side key in a vertical list can still move the page cursor, on the rule in DSG-39003.
  - 4. The app never calls prevent default for an unhandled key, on the rule in DSG-39003.
  - 5. A user who presses Home reaches the first enabled block in either list, on the rule in DSG-39001.
  - 6. The app never uses one orientation for a list that scrolls both ways, on the rule in DSG-39004.
  - 7. A test sends ArrowLeft to a vertical list and finds it unhandled, on the rule in DSG-39002.
- **Data:** the list's own orientation.
- **API and events:** none.
- **UI:** the block list; states: key unhandled.
- **Repo placement:** `packages/core/src/a11y/wcag.ts` for `handleRovingKey`.
- **Dependencies:** DSG-39000.
- **Acceptance:**
  - [ ] Side keys unhandled.
  - [ ] Nothing swallowed.
  - [ ] Cursor still moves.
  - [ ] Home and End work.
  - [ ] Test covers it.
- **Test plan:** unit (ArrowLeft in a vertical list), manual script (press each arrow in a vertical block list).
- **Sources:** `packages/core/src/a11y/wcag.ts`.
- **Baseline:** `[x]` `packages/core/src/a11y/wcag.ts` returns `handled: false` for an arrow key outside the orientation at commit 37105ab.
- **Arabic and RTL:** The handler does not swap the sides in a right to left page, so the caller must; a test covers it.

### DSG-39004 Limits of the roving focus state

- **Parent / sub-features:** child of DSG-39000, children DSG-39004.1 (the limits), DSG-39004.2 (the user), DSG-39004.3 (checks)
- **What it does:** Holds the limits for focus movement, and never lets one case widen what the state functions promise.
- **Rules and edge cases:**
  - 1. The focus state follows the limits here, on the rule in DSG-14500.
  - 2. The app never promises a focused block exists when the list is empty, on the rule in DSG-39004.
  - 3. A reader of the spec finds the limits in plain words, on the rule in DSG-39004.
  - 4. The app never changes a limit for one list, on the rule in DSG-39000.
  - 5. A tester who hits a limit sees which one, on the rule in DSG-39001.
  - 6. The app never counts a limit hit as a fault, on the rule in DSG-39003.
  - 7. A tester who reports a limit finds it logged, on the rule in DSG-39002.
- **Data:** the state's own limits.
- **API and events:** none.
- **UI:** none; this is a state rule.
- **Repo placement:** `packages/core/src/a11y/wcag.ts` for the state functions.
- **Dependencies:** DSG-39000.
- **Acceptance:**
  - [ ] Plain words.
  - [ ] No empty-list promise.
  - [ ] Limit named.
  - [ ] Not a fault.
  - [ ] Report logged.
- **Test plan:** unit (limit path), manual script (read the limits beside the functions).
- **Sources:** `packages/core/src/a11y/wcag.ts`.
- **Baseline:** `[ ]` `packages/core/src/a11y/wcag.ts` holds the state functions at commit 37105ab and no rule covers their limits.
- **Arabic and RTL:** Direction independent.
