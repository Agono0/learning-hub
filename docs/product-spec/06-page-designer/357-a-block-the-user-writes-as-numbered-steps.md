# 06.357 Page designer: a block the user writes as numbered steps

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Formatting inside a text block is DSG-31700, a checklist inside a block is DSG-9700, and block data lives in `packages/db/src/repos/canvas.ts`.

### DSG-35700 A block the user writes as numbered steps

- **Parent / sub-features:** child of DSG-31700, children DSG-35700.1 (the steps), DSG-35700.2 (the user), DSG-35700.3 (limits)
- **What it does:** Numbers a block's lines as steps in order, and never renumbers them behind the user's back.
- **Rules and edge cases:**
  - 1. A user numbers a block's lines as steps, on the rule in DSG-31700.
  - 2. The app never renumbers steps behind the user's back, on the rule in DSG-35704.
  - 3. A user who writes steps sees each number in plain words, on the rule in DSG-35700.
  - 4. The app never changes the step words, on the rule in DSG-35700.
  - 5. A reader who reads them sees the numbers in the reader's own direction, on the rule in DSG-35702.
  - 6. The app never counts steps as a checklist, on the rule in DSG-9700.
  - 7. A user who takes the numbers off sees the lines as plain words, on the rule in DSG-35701.
- **Data:** the block's own text.
- **API and events:** none.
- **UI:** the block editor; states: numbered steps.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-31700.
- **Acceptance:**
  - [ ] Steps numbered.
  - [ ] Nothing renumbered.
  - [ ] Numbers shown.
  - [ ] Words kept.
  - [ ] Numbers removable.
- **Test plan:** unit (steps path), manual script (write three steps and read them).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` stores page blocks at commit 37105ab and no rule covers numbered steps.
- **Arabic and RTL:** The numbers sit at the reader's own starting edge.

### DSG-35701 A step the user moves up

- **Parent / sub-features:** child of DSG-35700, children DSG-35701.1 (the move), DSG-35701.2 (the user), DSG-35701.3 (limits)
- **What it does:** Moves a step and renumbers the ones around it, and never leaves two steps with the same number.
- **Rules and edge cases:**
  - 1. A moved step takes its place and the rest renumber, on the rule in DSG-31700.
  - 2. The app never leaves two steps with the same number, on the rule in DSG-35704.
  - 3. A user who moves one sees the new order in plain words, on the rule in DSG-35701.
  - 4. The app never changes the step words on the way, on the rule in DSG-35701.
  - 5. A reader who reads them sees the numbers run in order, on the rule in DSG-35700.
  - 6. The app never counts the move as a new step, on the rule in DSG-35704.
  - 7. A user who moves it back sees the numbers they had, on the rule in DSG-35701.
- **Data:** the block's own text.
- **API and events:** none.
- **UI:** the block editor; states: step moved.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-35700.
- **Acceptance:**
  - [ ] Order changed.
  - [ ] No duplicate numbers.
  - [ ] New order shown.
  - [ ] Words kept.
  - [ ] Move back works.
- **Test plan:** unit (move path), manual script (move the last step to the top).
- **Sources:** our design.
- **Baseline:** no rule covers moving a step at commit 37105ab.
- **Arabic and RTL:** The order runs in the reader's own reading direction.

### DSG-35702 A step with a picture inside it

- **Parent / sub-features:** child of DSG-35700, children DSG-35702.1 (the picture), DSG-35702.2 (the user), DSG-35702.3 (limits)
- **What it does:** Keeps a picture inside its own step, and never lets it push the numbers out of line.
- **Rules and edge cases:**
  - 1. A picture inside a step stays with that step, on the rule in DSG-31700.
  - 2. The app never lets a picture push the numbers out of line, on the rule in DSG-35704.
  - 3. A user who adds one sees the step's own number beside it, on the rule in DSG-35702.
  - 4. The app never changes the step words for a picture, on the rule in DSG-35702.
  - 5. A reader who reads them sees each picture with its step, on the rule in DSG-35700.
  - 6. The app never counts a picture as a step of its own, on the rule in DSG-35704.
  - 7. A user who takes the picture out sees the step words alone, on the rule in DSG-35702.
- **Data:** the block's own text and pictures.
- **API and events:** none.
- **UI:** the block editor; states: picture in a step.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-35700.
- **Acceptance:**
  - [ ] Picture with its step.
  - [ ] Numbers in line.
  - [ ] Number beside it.
  - [ ] Words kept.
  - [ ] Picture removable.
- **Test plan:** unit (picture path), manual script (put a picture in the second step).
- **Sources:** our design.
- **Baseline:** no rule covers a picture inside a step at commit 37105ab.
- **Arabic and RTL:** The number and the picture sit at the reader's own starting edge.

### DSG-35703 Steps a user pastes from another page

- **Parent / sub-features:** child of DSG-35700, children DSG-35703.1 (the paste), DSG-35703.2 (the user), DSG-35703.3 (limits)
- **What it does:** Numbers pasted lines from one on the page they land on, and never carries the other page's numbers over.
- **Rules and edge cases:**
  - 1. Pasted lines number from one where they land, on the rule in DSG-31700.
  - 2. The app never carries another page's numbers over, on the rule in DSG-35704.
  - 3. A user who pastes sees the new numbers in plain words, on the rule in DSG-35703.
  - 4. The app never changes the pasted words, on the rule in DSG-35703.
  - 5. A reader who reads them sees one run of numbers, on the rule in DSG-35700.
  - 6. The app never counts a paste as a new block, on the rule in DSG-35704.
  - 7. A user who pastes into the middle sees the steps after renumber, on the rule in DSG-35703.
- **Data:** the block's own text.
- **API and events:** none.
- **UI:** the block editor; states: steps pasted.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-35700.
- **Acceptance:**
  - [ ] Numbers from one.
  - [ ] Nothing carried over.
  - [ ] New numbers shown.
  - [ ] Words kept.
  - [ ] Middle paste renumbers.
- **Test plan:** unit (paste path), manual script (paste steps from another page).
- **Sources:** our design.
- **Baseline:** no rule covers pasting numbered steps at commit 37105ab.
- **Arabic and RTL:** The numbers follow the text's own direction.

### DSG-35704 What numbered steps never change

- **Parent / sub-features:** child of DSG-35700, children DSG-35704.1 (the limits), DSG-35704.2 (the user), DSG-35704.3 (limits)
- **What it does:** Keeps numbering a way a block's lines read, and never a change to their words, the page or another block.
- **Rules and edge cases:**
  - 1. Numbering never changes the step words, on the rule in DSG-35704.
  - 2. Numbering never changes the block's own kind, on the rule in DSG-28600.
  - 3. Numbering never changes the page's own order, on the rule in DSG-35704.
  - 4. Numbering never changes another block's own text, on the rule in DSG-35704.
  - 5. Numbering never changes what a reader's own search finds, on the rule in DSG-35704.
  - 6. Numbering never changes the page's own tokens, on the rule in DSG-28200.
  - 7. Numbering never changes the page's own name or address, on the rule in DSG-35704.
- **Data:** none.
- **API and events:** none.
- **UI:** the block editor; states: any numbering.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-35700.
- **Acceptance:**
  - [ ] Words kept.
  - [ ] Kind kept.
  - [ ] Order kept.
  - [ ] Other blocks kept.
  - [ ] Tokens kept.
- **Test plan:** unit (no stored change), manual script (number a block and compare the page).
- **Sources:** our design.
- **Baseline:** no rule covers what numbered steps never change at commit 37105ab.
- **Arabic and RTL:** Direction independent.
