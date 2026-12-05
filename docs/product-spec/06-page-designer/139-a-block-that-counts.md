# 06.139 Page designer: a block that counts

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Block bodies are stored through `packages/db/src/repos/canvas.ts` and the block model is DSG-4000. The checklist block is DSG-9700 and a page's width is DSG-13500.

### DSG-13900 A counter block placed in a page

- **Parent / sub-features:** child of DSG-4000, children DSG-13900.1 (the number), DSG-13900.2 (the label), DSG-13900.3 (limits)
- **What it does:** Adds a block that shows one number the user steps up and down, for counting things while reading a page.
- **Rules and edge cases:**
  - 1. A new counter block starts at zero and the app never starts it at one.
  - 2. The block shows its number and a short label the user types, and the app never shows a label the user did not type.
  - 3. The app keeps the number with the block and shows it again the next time the page is opened.
  - 4. The block sits in the page like any other block and moves with the arrow keys, on the rule in DSG-12200.
  - 5. The app never shares one number between two counter blocks.
  - 6. A counter block never counts anything on its own and the app never ties it to a habit, a task or a session.
  - 7. The app never shows a line about a counter at zero.
- **Data:** blocks.kind `counter`, blocks.body json holding the value and the label, migration 040.
- **API and events:** PATCH `/api/blocks/:id`; emits `block.updated`.
- **UI:** the block kind picker carries a counter entry; states: zero, counted, label empty.
- **Repo placement:** core block module `packages/core/src/canvas/` (new), db repo `packages/db/src/repos/canvas.ts`, web component for the block (path unknown at 37105ab).
- **Dependencies:** DSG-4000, DSG-12200, DSG-9700.
- **Acceptance:**
  - [ ] Starts at zero.
  - [ ] Number and label kept.
  - [ ] Survives a reopen.
  - [ ] Moves with the arrow keys.
  - [ ] No tie to another feature.
- **Test plan:** unit (counter body round trip), UI (placing the block), manual script (count to five, reopen the page).
- **Sources:** our design.
- **Baseline:** `[ ]` the block kinds at commit 37105ab carry no counter kind and `packages/db/src/repos/canvas.ts` stores block bodies as text.
- **Arabic and RTL:** The number shows Arabic numerals under the numbers research file and sits on the right of its label in a right to left page.

### DSG-13901 The counter stepped up

- **Parent / sub-features:** child of DSG-13900, children DSG-13901.1 (the step), DSG-13901.2 (the save), DSG-13901.3 (limits)
- **What it does:** Steps a counter up by one each time the user presses it, without the page jumping or the count doubling.
- **Rules and edge cases:**
  - 1. A press steps the counter up by one and the app never adds more than one for a press.
  - 2. A press held down steps once and the app never counts a held key as many presses.
  - 3. The app saves the number after each step and the app never waits for the user to leave the page.
  - 4. A step made while offline is kept and the app sends the last number when the page is back online.
  - 5. The app never reorders the page's blocks after a step and never moves the counter.
  - 6. A step on a locked page does nothing, on the rule in DSG-13801.
  - 7. The app never shows a line after a step.
- **Data:** blocks.body json, value as an integer, migration 040.
- **API and events:** PATCH `/api/blocks/:id` with the body; emits `block.updated`.
- **UI:** the counter block; states: pressed, saved, offline queued, locked.
- **Repo placement:** core block module (new), db repo `packages/db/src/repos/canvas.ts`, web component (path unknown).
- **Dependencies:** DSG-13900, DSG-13801.
- **Acceptance:**
  - [ ] One step per press.
  - [ ] Held key steps once.
  - [ ] Saved after each step.
  - [ ] Offline steps kept.
  - [ ] Locked page ignores the step.
- **Test plan:** unit (step maths), UI (press and hold), manual script (step offline then go online).
- **Sources:** our design.
- **Baseline:** `[ ]` no counter block exists at commit 37105ab.
- **Arabic and RTL:** Direction independent; the step control sits on the same side of the number in both directions.

### DSG-13902 The counter stepped back

- **Parent / sub-features:** child of DSG-13900, children DSG-13902.1 (the step), DSG-13902.2 (the floor), DSG-13902.3 (limits)
- **What it does:** Takes a counter back by one when the user counted something twice, and stops at zero.
- **Rules and edge cases:**
  - 1. A press steps the counter back by one and the app never takes it below zero.
  - 2. A counter at zero stays at zero and the app never shows a minus sign or a warning.
  - 3. The app saves the number after each step back.
  - 4. The app never resets a counter to zero on its own, not on a reopen and not at midnight.
  - 5. The user resets a counter with a control that shows what it will do, and the app never resets on a single stray press.
  - 6. A step back after the app was closed works on the number the app holds.
  - 7. The app never shows a line after a step back.
- **Data:** blocks.body json, value as an integer with a floor of zero, migration 040.
- **API and events:** PATCH `/api/blocks/:id`.
- **UI:** the counter block; states: stepped back, at zero, reset offered.
- **Repo placement:** core block module (new), db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-13900, DSG-13901.
- **Acceptance:**
  - [ ] One step back per press.
  - [ ] Floor at zero.
  - [ ] Saved after each step.
  - [ ] No reset on its own.
  - [ ] Reset needs a clear control.
- **Test plan:** unit (floor at zero), UI (reset control), manual script (step back past zero).
- **Sources:** our design.
- **Baseline:** `[ ]` no counter block exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-13903 A counter that reaches the top of its range

- **Parent / sub-features:** child of DSG-13900, children DSG-13903.1 (the top), DSG-13903.2 (the words), DSG-13903.3 (limits)
- **What it does:** Keeps a counter at the top of what the app can hold without a message, a rollover or a lost count.
- **Rules and edge cases:**
  - 1. A counter stops at the top of its range and the app never rolls over to zero.
  - 2. The top of the range is nine hundred and ninety nine for a counter the user has not changed, proposal, and the app never lets a counter reach a number it cannot draw.
  - 3. The user sets a top for a counter when they want one and the app never sets one for them.
  - 4. A press at the top does nothing and the app never shows a line about the top.
  - 5. The app never drops a digit or shortens the number to make it fit.
  - 6. A counter near its top keeps its width and the app never reflows the page.
  - 7. A number the app reads that is past the top is drawn at the top and the app never refuses to open the page.
- **Data:** blocks.body json, value and optional top as integers, proposal, migration 040.
- **API and events:** PATCH `/api/blocks/:id` rejects a value past the top with a plain error.
- **UI:** the counter block; states: at the top, top set, page with a bad value.
- **Repo placement:** core block module (new), db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-13900, DSG-13901.
- **Acceptance:**
  - [ ] No rollover.
  - [ ] Press at the top does nothing.
  - [ ] No line shown.
  - [ ] Number not shortened.
  - [ ] Page opens with a bad value.
- **Test plan:** unit (top clamp), handler test (PATCH past the top), manual script (count to the top).
- **Sources:** our design.
- **Baseline:** `[ ]` no counter block exists at commit 37105ab.
- **Arabic and RTL:** A four digit number uses Latin digits in a Latin page and Arabic digits under the numbers research file in an Arabic page.

### DSG-13904 What a counter never does

- **Parent / sub-features:** child of DSG-13900, children DSG-13904.1 (no history), DSG-13904.2 (no report), DSG-13904.3 (limits)
- **What it does:** Keeps a counter a number on a page and nothing more, so it never becomes a log, a reminder or a measure of the user.
- **Rules and edge cases:**
  - 1. The app never keeps a history of a counter's steps and never shows when a step was made.
  - 2. The app never sends a counter's number to a service, including the model features.
  - 3. The app never reports a counter's number to anyone and never counts counters.
  - 4. The app never shows a chart, a streak or a total across pages.
  - 5. The app never ties a counter to a habit, a session or a task, on the rule in DSG-13900.
  - 6. The app never reminds the user to step a counter.
  - 7. The help states in one sentence that a counter keeps one number and no history.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** DSG-13900.
- **Acceptance:**
  - [ ] No history.
  - [ ] Nothing sent.
  - [ ] Nothing reported.
  - [ ] No chart or total.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no model call takes a counter body, check no report path exists.
- **Sources:** our design.
- **Baseline:** `[ ]` no counter block exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
