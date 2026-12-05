# 06.386 Page designer: a poll block a reader answers

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A block that moves once is DSG-38500, a block the user gives a fixed height is DSG-38400, and page blocks live in `packages/db/src/repos/canvas.ts`.

### DSG-38600 A poll block a reader answers

- **Parent / sub-features:** child of DSG-38400, children DSG-38600.1 (the question), DSG-38600.2 (the reader), DSG-38600.3 (limits)
- **What it does:** Lets the user put one question with a few choices on a page, and never asks the reader to sign in to answer.
- **Rules and edge cases:**
  - 1. A user adds one question with two to five choices, on the rule in DSG-38400.
  - 2. The app never asks the reader to sign in, on the rule in DSG-38604.
  - 3. A user who adds one sees the choices listed, on the rule in DSG-38600.
  - 4. The app never changes a choice after the first answer, on the rule in DSG-38600.
  - 5. A reader who answers sees the totals, on the rule in DSG-38602.
  - 6. The app never shows who gave which answer, on the rule in DSG-38604.
  - 7. A user who removes the block keeps the totals, on the rule in DSG-38601.
- **Data:** the block's own question and totals.
- **API and events:** none.
- **UI:** the poll block; states: question shown.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-38400.
- **Acceptance:**
  - [ ] Question added.
  - [ ] No sign-in.
  - [ ] Choices listed.
  - [ ] Choices fixed.
  - [ ] Totals kept.
- **Test plan:** unit (question path), manual script (add a poll and answer it).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` stores page blocks at commit 37105ab and no rule covers a poll block.
- **Arabic and RTL:** The choices run in the reading direction.

### DSG-38601 A reader who answers twice

- **Parent / sub-features:** child of DSG-38600, children DSG-38601.1 (the repeat), DSG-38601.2 (the reader), DSG-38601.3 (limits)
- **What it does:** Counts one answer for each device and never claims to know the reader.
- **Rules and edge cases:**
  - 1. A reader who answers twice on one device counts once, on the rule in DSG-38400.
  - 2. The app never claims to know who the reader is, on the rule in DSG-38604.
  - 3. A reader who returns sees the answer given, on the rule in DSG-38601.
  - 4. The app never blocks a reader on another device, on the rule in DSG-38601.
  - 5. A user who reads the totals sees the limit named, on the rule in DSG-38602.
  - 6. The app never calls the count exact, on the rule in DSG-38604.
  - 7. A reader who clears the browser may answer again, on the rule in DSG-38600.
- **Data:** the device's own answer mark.
- **API and events:** none.
- **UI:** the poll block; states: already answered.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-38600.
- **Acceptance:**
  - [ ] Counted once.
  - [ ] Reader unknown.
  - [ ] Answer shown.
  - [ ] Other device free.
  - [ ] Not exact.
- **Test plan:** unit (repeat path), manual script (answer twice on one device).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` stores page blocks at commit 37105ab and no rule covers repeat answers.
- **Arabic and RTL:** Direction independent.

### DSG-38602 Totals a reader sees

- **Parent / sub-features:** child of DSG-38600, children DSG-38602.1 (the totals), DSG-38602.2 (the reader), DSG-38602.3 (limits)
- **What it does:** Shows counts and shares for each choice, and never shows a share before enough answers exist.
- **Rules and edge cases:**
  - 1. A reader sees a count for each choice, on the rule in DSG-38400.
  - 2. The app never shows a share before five answers exist, on the rule in DSG-38604.
  - 3. A reader who sees it reads the number of answers, on the rule in DSG-38602.
  - 4. The app never rounds a share to hide a small count, on the rule in DSG-38602.
  - 5. A user who reads the totals sees the same figures, on the rule in DSG-38603.
  - 6. The app never hides a choice nobody picked, on the rule in DSG-38604.
  - 7. A reader who reloads sees updated totals, on the rule in DSG-38601.
- **Data:** the block's own totals.
- **API and events:** none.
- **UI:** the poll block; states: totals shown.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-38600.
- **Acceptance:**
  - [ ] Counts shown.
  - [ ] Shares wait.
  - [ ] Answers named.
  - [ ] No rounding.
  - [ ] Reload updates.
- **Test plan:** unit (totals path), manual script (answer four times and then five).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` stores page blocks at commit 37105ab and no rule covers poll totals.
- **Arabic and RTL:** Numbers follow the app language.

### DSG-38603 A poll the user closes

- **Parent / sub-features:** child of DSG-38600, children DSG-38603.1 (the close), DSG-38603.2 (the user), DSG-38603.3 (limits)
- **What it does:** Stops new answers when the user closes the poll, and never removes the totals.
- **Rules and edge cases:**
  - 1. A user closes a poll in one touch, on the rule in DSG-38400.
  - 2. The app never removes the totals, on the rule in DSG-38604.
  - 3. A user who closes one sees it marked closed, on the rule in DSG-38603.
  - 4. The app never drops an answer sent before the close, on the rule in DSG-38603.
  - 5. A reader who opens it sees the totals only, on the rule in DSG-38602.
  - 6. The app never reopens it on its own, on the rule in DSG-38604.
  - 7. A user who reopens it keeps the old totals, on the rule in DSG-38601.
- **Data:** the poll's own state.
- **API and events:** none.
- **UI:** the poll block; states: closed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-38600.
- **Acceptance:**
  - [ ] Closes.
  - [ ] Totals kept.
  - [ ] Marked closed.
  - [ ] Early answers kept.
  - [ ] Reopens.
- **Test plan:** unit (close path), manual script (close a poll and reopen it).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` stores page blocks at commit 37105ab and no rule covers closing a poll.
- **Arabic and RTL:** Direction independent.

### DSG-38604 Limits of a poll block

- **Parent / sub-features:** child of DSG-38600, children DSG-38604.1 (the limits), DSG-38604.2 (the user), DSG-38604.3 (checks)
- **What it does:** Holds the limits for a poll, and never lets one case widen what the app collects.
- **Rules and edge cases:**
  - 1. A poll follows the limits here, on the rule in DSG-38400.
  - 2. The app never collects anything but the chosen answer, on the rule in DSG-38604.
  - 3. A user who reads the limits finds them in plain words, on the rule in DSG-38604.
  - 4. The app never changes a limit for one poll, on the rule in DSG-38600.
  - 5. A user who hits a limit sees which one, on the rule in DSG-38601.
  - 6. The app never counts a limit hit as a fault, on the rule in DSG-38603.
  - 7. A user who reports a limit finds it logged, on the rule in DSG-38602.
- **Data:** the poll's own limits.
- **API and events:** none.
- **UI:** the poll block; states: limit shown.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-38600.
- **Acceptance:**
  - [ ] Plain words.
  - [ ] Only the answer kept.
  - [ ] Limit named.
  - [ ] Not a fault.
  - [ ] Report logged.
- **Test plan:** unit (limit path), manual script (add a sixth choice).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` stores page blocks at commit 37105ab and no rule covers poll limits.
- **Arabic and RTL:** Direction independent.
