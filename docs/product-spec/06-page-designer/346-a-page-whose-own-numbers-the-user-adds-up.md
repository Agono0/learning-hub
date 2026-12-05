# 06.346 Page designer: a page whose own numbers the user adds up

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A table filled from lines is DSG-32400, a block's settings are DSG-28600, and block data lives in `packages/db/src/repos/canvas.ts`.

### DSG-34600 A page whose own numbers the user adds up

- **Parent / sub-features:** child of DSG-32400, children DSG-34600.1 (the sum), DSG-34600.2 (the user), DSG-34600.3 (limits)
- **What it does:** Adds up numbers a user types into a block and shows the total, and never guesses a number that is not there.
- **Rules and edge cases:**
  - 1. A user adds up the numbers in a block, on the rule in DSG-32400.
  - 2. The app never guesses a number a user did not type, on the rule in DSG-34604.
  - 3. A user who adds up sees the total in plain words, on the rule in DSG-34600.
  - 4. The app never changes the numbers the user typed, on the rule in DSG-34600.
  - 5. A user who changes one number sees the total follow, on the rule in DSG-34602.
  - 6. The app never counts a total as a number the user typed, on the rule in DSG-34604.
  - 7. A user who takes the sum off sees the numbers as they were, on the rule in DSG-34601.
- **Data:** the block's own numbers.
- **API and events:** none.
- **UI:** the block editor; states: total shown.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-32400.
- **Acceptance:**
  - [ ] Total right.
  - [ ] Nothing guessed.
  - [ ] Total shown.
  - [ ] Numbers kept.
  - [ ] Follows an edit.
- **Test plan:** unit (sum path), manual script (add four numbers and read the total).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` stores page blocks at commit 37105ab and no rule covers adding up numbers in a block.
- **Arabic and RTL:** Numbers read in the user's own direction and never reverse.

### DSG-34601 A block with a word where a number should be

- **Parent / sub-features:** child of DSG-34600, children DSG-34601.1 (the word), DSG-34601.2 (the user), DSG-34601.3 (limits)
- **What it does:** Says plainly which line it could not add, and never skips a line without saying so.
- **Rules and edge cases:**
  - 1. A line with a word where a number belongs says so in plain words, on the rule in DSG-32400.
  - 2. The app never skips a line without saying so, on the rule in DSG-34604.
  - 3. A user who looks sees the line's own text, on the rule in DSG-34601.
  - 4. The app never changes the line's own text to make it add, on the rule in DSG-34601.
  - 5. A user who fixes the line sees the total follow, on the rule in DSG-34600.
  - 6. The app never counts the bad line as zero in secret, on the rule in DSG-34604.
  - 7. A user who leaves it sees the total of the rest with the line named, on the rule in DSG-34601.
- **Data:** the block's own numbers.
- **API and events:** none.
- **UI:** the block editor; states: line refused.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-34600.
- **Acceptance:**
  - [ ] Line named.
  - [ ] Nothing skipped quietly.
  - [ ] Text kept.
  - [ ] Fix updates the total.
  - [ ] Rest still added.
- **Test plan:** unit (bad line path), manual script (put a word in a number line).
- **Sources:** our design.
- **Baseline:** no rule covers a word where a number belongs at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### DSG-34602 A total a reader sees on a shared page

- **Parent / sub-features:** child of DSG-34600, children DSG-34602.1 (the reader), DSG-34602.2 (the reader), DSG-34602.3 (limits)
- **What it does:** Shows a reader the total as it stands, and never lets a reader change the numbers behind it.
- **Rules and edge cases:**
  - 1. A reader sees the total as it stands, on the rule in DSG-32400.
  - 2. The app never lets a reader change the numbers behind it, on the rule in DSG-34604.
  - 3. A reader who reads it sees the total with the numbers, on the rule in DSG-34602.
  - 4. The app never changes the page's own numbers for a reader, on the rule in DSG-34602.
  - 5. A user who edits a number sees the reader's next look follow, on the rule in DSG-34600.
  - 6. The app never counts a reader's look as an edit, on the rule in DSG-34604.
  - 7. A reader on a printed sheet sees the total printed with the numbers, on the rule in DSG-34602.
- **Data:** the block's own numbers.
- **API and events:** none.
- **UI:** the page; states: total read.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-34600.
- **Acceptance:**
  - [ ] Total shown to a reader.
  - [ ] Reader cannot edit.
  - [ ] Numbers beside it.
  - [ ] Edits reach the reader.
  - [ ] Printed with the numbers.
- **Test plan:** unit (reader path), manual script (open a page with a total as a reader).
- **Sources:** our design.
- **Baseline:** no rule covers a total seen by a reader at commit 37105ab.
- **Arabic and RTL:** The total and its numbers read in the reader's own direction.

### DSG-34603 A total the user rounds

- **Parent / sub-features:** child of DSG-34600, children DSG-34603.1 (the rounding), DSG-34603.2 (the user), DSG-34603.3 (limits)
- **What it does:** Lets a user show a rounded total and never loses the exact figure behind it.
- **Rules and edge cases:**
  - 1. A user shows a rounded total, on the rule in DSG-32400.
  - 2. The app never loses the exact figure behind a rounded one, on the rule in DSG-34604.
  - 3. A user who rounds sees the exact figure in plain words, on the rule in DSG-34603.
  - 4. The app never changes the numbers the user typed to round them, on the rule in DSG-34603.
  - 5. A reader who looks sees the rounded figure as the user set it, on the rule in DSG-34600.
  - 6. The app never counts a rounded total as the exact one, on the rule in DSG-34604.
  - 7. A user who takes rounding off sees the exact figure again, on the rule in DSG-34603.
- **Data:** the block's own numbers.
- **API and events:** none.
- **UI:** the block editor; states: rounded total.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-34600.
- **Acceptance:**
  - [ ] Rounding works.
  - [ ] Exact figure kept.
  - [ ] Both shown to the user.
  - [ ] Numbers kept.
  - [ ] Rounding removable.
- **Test plan:** unit (rounding path), manual script (round a total and check the exact figure).
- **Sources:** our design.
- **Baseline:** no rule covers a rounded total at commit 37105ab.
- **Arabic and RTL:** Direction follows the user's own reading direction.

### DSG-34604 What a total never changes

- **Parent / sub-features:** child of DSG-34600, children DSG-34604.1 (the limits), DSG-34604.2 (the user), DSG-34604.3 (limits)
- **What it does:** Keeps a total a figure worked out from numbers, and never a change to the numbers, the block or the page.
- **Rules and edge cases:**
  - 1. A total never changes the numbers the user typed, on the rule in DSG-34604.
  - 2. A total never changes the block's own text, on the rule in DSG-34604.
  - 3. A total never changes the block's own kind, on the rule in DSG-28600.
  - 4. A total never changes the page's own order, on the rule in DSG-34604.
  - 5. A total never changes another block's own numbers, on the rule in DSG-34604.
  - 6. A total never changes what a reader's own search finds, on the rule in DSG-34604.
  - 7. A total never changes the page's own tokens, on the rule in DSG-34604.
- **Data:** none.
- **API and events:** none.
- **UI:** the block editor; states: any total.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-34600.
- **Acceptance:**
  - [ ] Numbers kept.
  - [ ] Text kept.
  - [ ] Kind kept.
  - [ ] Order kept.
  - [ ] Tokens kept.
- **Test plan:** unit (no stored change), manual script (add a total and compare the page).
- **Sources:** our design.
- **Baseline:** no rule covers what a total never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
