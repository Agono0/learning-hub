# 06.388 Page designer: a block that holds a rating

**Status:** reachable - `packages/core/src/a11y.ts` exists and the import graph reaches it; `packages/core/tests/a11y-wcag.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A block that counts is DSG-13900, a block that holds a date is DSG-14300, and page blocks live in `packages/db/src/repos/canvas.ts`.

### DSG-38800 A block that holds a rating

- **Parent / sub-features:** child of DSG-13900, children DSG-38800.1 (the value), DSG-38800.2 (the user), DSG-38800.3 (limits)
- **What it does:** Holds one rating from zero to five that the user sets, and never lets a reader change it.
- **Rules and edge cases:**
  - 1. A user sets a rating from zero to five in half steps, on the rule in DSG-13900.
  - 2. The app never lets a reader change it, on the rule in DSG-38804.
  - 3. A user who sets one sees the number named beside the marks, on the rule in DSG-38800.
  - 4. The app never rounds a half step up, on the rule in DSG-38800.
  - 5. A reader who opens the page sees the rating as set, on the rule in DSG-38802.
  - 6. The app never averages the rating with any other, on the rule in DSG-38804.
  - 7. A user who clears it leaves the block empty, on the rule in DSG-38801.
- **Data:** the block's own rating value.
- **API and events:** none.
- **UI:** the rating block; states: rating set.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-13900.
- **Acceptance:**
  - [ ] Half steps work.
  - [ ] Readers cannot change it.
  - [ ] Number named.
  - [ ] No rounding up.
  - [ ] Clearing works.
- **Test plan:** unit (value path), manual script (set 3.5 and open the page as a reader).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` stores page blocks at commit 37105ab and no rule covers a rating block.
- **Arabic and RTL:** The marks fill from the reading side.

### DSG-38801 A rating a screen reader announces

- **Parent / sub-features:** child of DSG-38800, children DSG-38801.1 (the words), DSG-38801.2 (the reader), DSG-38801.3 (limits)
- **What it does:** Announces the rating as words such as three and a half out of five, and never reads the marks as symbols.
- **Rules and edge cases:**
  - 1. A screen reader says three and a half out of five, on the rule in DSG-13900.
  - 2. The app never reads the marks as symbols, on the rule in DSG-38804.
  - 3. A reader who listens hears the scale named, on the rule in DSG-38801.
  - 4. The app never says the rating twice for one block, on the rule in DSG-38801.
  - 5. A user who adds a label sees it read before the number, on the rule in DSG-38802.
  - 6. The app never drops the scale when the label is long, on the rule in DSG-38804.
  - 7. A reader with no rating hears that none is set, on the rule in DSG-38800.
- **Data:** the block's own label and value.
- **API and events:** none.
- **UI:** the rating block; states: announced.
- **Repo placement:** `packages/core/src/a11y.ts` for accessible names.
- **Dependencies:** DSG-38800.
- **Acceptance:**
  - [ ] Words used.
  - [ ] No symbols read.
  - [ ] Scale named.
  - [ ] Once only.
  - [ ] Empty case spoken.
- **Test plan:** unit (name path), manual script (read a rating with a screen reader).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/a11y.ts` holds accessible names at commit 37105ab and no rule covers a rating announcement.
- **Arabic and RTL:** The words follow the app language.

### DSG-38802 A rating shown in a small block

- **Parent / sub-features:** child of DSG-38800, children DSG-38802.1 (the size), DSG-38802.2 (the reader), DSG-38802.3 (limits)
- **What it does:** Drops the marks for the number when the block is narrow, and never shows five cramped marks.
- **Rules and edge cases:**
  - 1. A narrow block shows the number in place of marks, on the rule in DSG-13900.
  - 2. The app never shows five cramped marks, on the rule in DSG-38804.
  - 3. A reader on a phone sees 3.5 of 5, on the rule in DSG-38802.
  - 4. The app never cuts the scale off the end, on the rule in DSG-38802.
  - 5. A user who widens the block sees the marks return, on the rule in DSG-38803.
  - 6. The app never changes the stored value to fit, on the rule in DSG-38804.
  - 7. A user who previews on a phone sees the same, on the rule in DSG-38801.
- **Data:** the block's own width.
- **API and events:** none.
- **UI:** the rating block; states: narrow.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-38800.
- **Acceptance:**
  - [ ] Number shown.
  - [ ] Never cramped.
  - [ ] Scale whole.
  - [ ] Marks return.
  - [ ] Value kept.
- **Test plan:** unit (size path), manual script (narrow the block on a phone).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` stores page blocks at commit 37105ab and no rule covers a narrow rating block.
- **Arabic and RTL:** Direction independent.

### DSG-38803 A rating the user wants on a different scale

- **Parent / sub-features:** child of DSG-38800, children DSG-38803.1 (the scale), DSG-38803.2 (the user), DSG-38803.3 (limits)
- **What it does:** Lets the user pick a scale of five or ten, and never converts an old value without saying so.
- **Rules and edge cases:**
  - 1. A user picks a scale of five or ten, on the rule in DSG-13900.
  - 2. The app never converts an old value without saying so, on the rule in DSG-38804.
  - 3. A user who switches sees the new value named, on the rule in DSG-38803.
  - 4. The app never loses the old value, on the rule in DSG-38803.
  - 5. A reader sees the new scale spelled out, on the rule in DSG-38802.
  - 6. The app never mixes two scales in one block, on the rule in DSG-38804.
  - 7. A user who switches back finds the old value, on the rule in DSG-38801.
- **Data:** the block's own scale.
- **API and events:** none.
- **UI:** the block settings panel; states: scale chosen.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-38800.
- **Acceptance:**
  - [ ] Scale chosen.
  - [ ] Conversion said.
  - [ ] Old value kept.
  - [ ] Scale spelled out.
  - [ ] Switching back works.
- **Test plan:** unit (scale path), manual script (switch from five to ten and back).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` stores page blocks at commit 37105ab and no rule covers a rating scale.
- **Arabic and RTL:** Direction independent.

### DSG-38804 Limits of a rating block

- **Parent / sub-features:** child of DSG-38800, children DSG-38804.1 (the limits), DSG-38804.2 (the user), DSG-38804.3 (checks)
- **What it does:** Holds the limits for a rating, and never lets one case widen what the block claims.
- **Rules and edge cases:**
  - 1. A rating block follows the limits here, on the rule in DSG-13900.
  - 2. The app never presents the rating as a reader's vote, on the rule in DSG-38804.
  - 3. A user who reads the limits finds them in plain words, on the rule in DSG-38804.
  - 4. The app never changes a limit for one page, on the rule in DSG-38800.
  - 5. A user who hits a limit sees which one, on the rule in DSG-38801.
  - 6. The app never counts a limit hit as a fault, on the rule in DSG-38803.
  - 7. A user who reports a limit finds it logged, on the rule in DSG-38802.
- **Data:** the block's own limits.
- **API and events:** none.
- **UI:** the rating block; states: limit shown.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-38800.
- **Acceptance:**
  - [ ] Plain words.
  - [ ] Not a vote.
  - [ ] Limit named.
  - [ ] Not a fault.
  - [ ] Report logged.
- **Test plan:** unit (limit path), manual script (type a value above the scale).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` stores page blocks at commit 37105ab and no rule covers rating limits.
- **Arabic and RTL:** Direction independent.
