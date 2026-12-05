# 06.387 Page designer: a block that rotates through the user's own tips

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A block that moves once is DSG-38500, a block the user gives a fixed height is DSG-38400, and page blocks live in `packages/db/src/repos/canvas.ts`.

### DSG-38700 A block that rotates through the user's own tips

- **Parent / sub-features:** child of DSG-38400, children DSG-38700.1 (the list), DSG-38700.2 (the reader), DSG-38700.3 (limits)
- **What it does:** Shows one tip at a time from a list the user wrote, and never pulls a tip from anywhere else.
- **Rules and edge cases:**
  - 1. A user writes a list of tips and a block shows one at a time, on the rule in DSG-38400.
  - 2. The app never pulls a tip from anywhere else, on the rule in DSG-38704.
  - 3. A user who writes the list sees the order named, on the rule in DSG-38700.
  - 4. The app never reorders the tips behind the user's back, on the rule in DSG-38700.
  - 5. A reader who opens the page sees one tip in full, on the rule in DSG-38702.
  - 6. The app never cuts a tip to fit the block, on the rule in DSG-38704.
  - 7. A user who deletes a tip finds the rest in order, on the rule in DSG-38701.
- **Data:** the block's own list of tips.
- **API and events:** none.
- **UI:** the tips block; states: one tip shown.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-38400.
- **Acceptance:**
  - [ ] One at a time.
  - [ ] Only the user's tips.
  - [ ] Order named.
  - [ ] Order kept.
  - [ ] Deleting works.
- **Test plan:** unit (list path), manual script (write five tips and open the page).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` stores page blocks at commit 37105ab and no rule covers a block that rotates through a list.
- **Arabic and RTL:** The tips read in the app direction.

### DSG-38701 A tip chosen each day

- **Parent / sub-features:** child of DSG-38700, children DSG-38701.1 (the day), DSG-38701.2 (the reader), DSG-38701.3 (limits)
- **What it does:** Changes the tip once a day at local midnight, and never changes it while a reader is looking.
- **Rules and edge cases:**
  - 1. The block shows the next tip each day at local midnight, on the rule in DSG-38400.
  - 2. The app never changes the tip while a reader looks, on the rule in DSG-38704.
  - 3. A reader who returns the next day sees the next tip, on the rule in DSG-38701.
  - 4. The app never skips a tip when a reader is away, on the rule in DSG-38701.
  - 5. A user who sets a different change time sees it kept, on the rule in DSG-38702.
  - 6. The app never uses the user's time zone for a reader elsewhere, on the rule in DSG-38704.
  - 7. A reader who reloads sees the same tip all day, on the rule in DSG-38700.
- **Data:** the block's own day count.
- **API and events:** none.
- **UI:** the tips block; states: tip of the day.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-38700.
- **Acceptance:**
  - [ ] Daily change.
  - [ ] Never while reading.
  - [ ] Next tip shown.
  - [ ] None skipped.
  - [ ] Stable all day.
- **Test plan:** unit (day path), manual script (open the page on two days).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` stores page blocks at commit 37105ab and no rule covers a tip chosen by day.
- **Arabic and RTL:** Direction independent.

### DSG-38702 A reader who steps through the tips

- **Parent / sub-features:** child of DSG-38700, children DSG-38702.1 (the step), DSG-38702.2 (the reader), DSG-38702.3 (limits)
- **What it does:** Lets a reader move to the next or earlier tip, and never traps them in a loop with no end marked.
- **Rules and edge cases:**
  - 1. A reader moves to the next or earlier tip, on the rule in DSG-38400.
  - 2. The app never traps a reader in a loop with no end marked, on the rule in DSG-38704.
  - 3. A reader who steps sees a count such as 2 of 5, on the rule in DSG-38702.
  - 4. The app never saves the reader's place for the user, on the rule in DSG-38702.
  - 5. A reader at the last tip sees the next control wrap to the first, on the rule in DSG-38703.
  - 6. The app never hides the controls on a touch screen, on the rule in DSG-38704.
  - 7. A reader using a keyboard steps with the arrow keys, on the rule in DSG-38701.
- **Data:** the reader's own place in the list.
- **API and events:** none.
- **UI:** the tips block; states: stepping.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-38700.
- **Acceptance:**
  - [ ] Next and earlier.
  - [ ] End marked.
  - [ ] Count shown.
  - [ ] Place private.
  - [ ] Arrow keys work.
- **Test plan:** unit (step path), manual script (step past the last tip).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` stores page blocks at commit 37105ab and no rule covers stepping through a list block.
- **Arabic and RTL:** The next control sits on the reading side.

### DSG-38703 A list with only one tip

- **Parent / sub-features:** child of DSG-38700, children DSG-38703.1 (the single), DSG-38703.2 (the user), DSG-38703.3 (limits)
- **What it does:** Shows the single tip with no controls, and never shows a count of 1 of 1.
- **Rules and edge cases:**
  - 1. A list with one tip shows it with no controls, on the rule in DSG-38400.
  - 2. The app never shows a count of 1 of 1, on the rule in DSG-38704.
  - 3. A user who has one tip sees a note that more can be added, on the rule in DSG-38703.
  - 4. The app never shows that note to readers, on the rule in DSG-38703.
  - 5. A reader who opens the page sees the tip as plain text, on the rule in DSG-38702.
  - 6. The app never adds a blank tip to fill the list, on the rule in DSG-38704.
  - 7. A user who adds a second tip sees the controls appear, on the rule in DSG-38701.
- **Data:** the block's own list of tips.
- **API and events:** none.
- **UI:** the tips block; states: single tip.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-38700.
- **Acceptance:**
  - [ ] No controls.
  - [ ] No count.
  - [ ] Note for the user.
  - [ ] No note for readers.
  - [ ] Controls appear.
- **Test plan:** unit (single path), manual script (add a second tip).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` stores page blocks at commit 37105ab and no rule covers a one-item list block.
- **Arabic and RTL:** Direction independent.

### DSG-38704 Limits of a block that rotates through tips

- **Parent / sub-features:** child of DSG-38700, children DSG-38704.1 (the limits), DSG-38704.2 (the user), DSG-38704.3 (checks)
- **What it does:** Holds the limits for a tips block, and never lets one case widen what the block shows.
- **Rules and edge cases:**
  - 1. A tips block follows the limits here, on the rule in DSG-38400.
  - 2. The app never shows more than 50 tips of 300 characters each, on the rule in DSG-38704.
  - 3. A user who reads the limits finds them in plain words, on the rule in DSG-38704.
  - 4. The app never changes a limit for one page, on the rule in DSG-38700.
  - 5. A user who hits a limit sees which one, on the rule in DSG-38701.
  - 6. The app never counts a limit hit as a fault, on the rule in DSG-38703.
  - 7. A user who reports a limit finds it logged, on the rule in DSG-38702.
- **Data:** the block's own limits.
- **API and events:** none.
- **UI:** the tips block; states: limit shown.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-38700.
- **Acceptance:**
  - [ ] Plain words.
  - [ ] Fifty tips at most.
  - [ ] Limit named.
  - [ ] Not a fault.
  - [ ] Report logged.
- **Test plan:** unit (limit path), manual script (add a fifty-first tip).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` stores page blocks at commit 37105ab and no rule covers tips block limits.
- **Arabic and RTL:** Direction independent.
