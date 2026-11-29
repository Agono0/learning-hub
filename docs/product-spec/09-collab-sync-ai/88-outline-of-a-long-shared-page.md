# 09.88 Outline of a long shared page

Repo facts checked at commit 37105ab against `packages/core/src/share-channels/engine.ts` (`MAX_CONTENT_DEPTH` 32, `MAX_CONTENT_NODES` 100,000), COL-194 (memory on a busy shared page) and COL-291 (what loads first). Marks: `[x]` exists, `[~]` partial, `[ ]` not built. A long page needs a way to see its shape and jump around while others edit.

### COL-910 The outline

- **Parent / sub-features:** parent COL-291, children COL-910.1 to COL-910.2
- **What it does:** A list of headings of the open page.
- **Rules and edge cases:**
  1. The outline lists headings down to level 4 (proposal).
  2. Selecting an item scrolls to it and does not change the page.
  3. The outline updates within 1 second of a remote heading change.
  4. A heading with no text shows as untitled.
  5. The outline is computed on the device from the content already loaded.
  6. A test asserts that an empty heading shows as untitled.
- **Data:** none.
- **API and events:** none.
- **UI:** an outline panel.
- **Repo placement:** `packages/core/src/outline/model.ts` (new).
- **Dependencies:** COL-291
- **Acceptance:**
  - [ ] Four levels.
  - [ ] Local computation.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No outline exists.
- **Arabic and RTL:** The panel sits on the start side and mirrors in RTL.

### COL-911 Where others are

- **Parent / sub-features:** parent COL-910, children COL-911.1 to COL-911.2
- **What it does:** Shows which sections have people in them.
- **Rules and edge cases:**
  1. A small count appears next to a heading when other members are inside that section.
  2. Names are not shown in the outline.
  3. The count follows the presence privacy settings (COL-015).
  4. A hidden member is not counted.
  5. Counts update at the presence rate (COL-710 debounce).
  6. A test asserts that hidden members are not counted.
- **Data:** none.
- **API and events:** none.
- **UI:** count badges.
- **Repo placement:** `packages/core/src/outline/presence.ts` (new).
- **Dependencies:** COL-910, COL-015
- **Acceptance:**
  - [ ] Counts only.
  - [ ] Privacy honored.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No outline presence exists.
- **Arabic and RTL:** Counts use Western digits.

### COL-912 Comments in the outline

- **Parent / sub-features:** parent COL-910, children COL-912.1 to COL-912.2
- **What it does:** Shows where open discussion is.
- **Rules and edge cases:**
  1. A dot marks a section with open comments.
  2. The dot shows only for threads the member can read.
  3. Selecting the dot opens the first open thread.
  4. Resolved threads do not show a dot.
  5. Pinned comments show a pin mark (COL-503).
  6. A test asserts that unreadable threads are not marked.
- **Data:** none.
- **API and events:** none.
- **UI:** dots and pin marks.
- **Repo placement:** `packages/core/src/outline/comments.ts` (new).
- **Dependencies:** COL-910, COL-503
- **Acceptance:**
  - [ ] Readable threads only.
  - [ ] Resolved are hidden.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No outline comment marks exist.
- **Arabic and RTL:** Marks sit on the end side.

### COL-913 Very large pages

- **Parent / sub-features:** parent COL-910, children COL-913.1 to COL-913.2
- **What it does:** States behavior near the limits.
- **Rules and edge cases:**
  1. Above 50,000 nodes (half of the cap, proposal) the outline lists top-level headings only until expanded.
  2. Expanding a branch loads it on demand.
  3. A page at the 100,000-node cap shows a notice and the outline still works.
  4. Depth beyond 32 is refused at write, so the outline never exceeds 32 levels.
  5. The outline never holds more than 500 items in view (proposal).
  6. A test asserts the 50,000-node switch.
- **Data:** none.
- **API and events:** none.
- **UI:** an expand control.
- **Repo placement:** `packages/core/src/outline/large.ts` (new).
- **Dependencies:** COL-910, COL-194
- **Acceptance:**
  - [ ] Switch at 50,000.
  - [ ] Cap notice shown.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] Node and depth constants exist in `packages/core/src/share-channels/engine.ts`; the outline does not use them.
- **Arabic and RTL:** Numbers use Western digits.

### COL-914 Keyboard and readers

- **Parent / sub-features:** parent COL-910, children COL-914.1 to COL-914.2
- **What it does:** States accessibility.
- **Rules and edge cases:**
  1. The outline is a navigable list with level announced.
  2. Arrow keys move, Enter jumps, Escape returns to the page.
  3. Focus returns to the previous place after jump back.
  4. A jump back action exists for one step.
  5. Counts and dots have text for readers.
  6. A test asserts the jump back.
- **Data:** none.
- **API and events:** none.
- **UI:** a back action.
- **Repo placement:** `packages/core/src/outline/a11y.ts` (new).
- **Dependencies:** COL-910, COL-204
- **Acceptance:**
  - [ ] Keyboard complete.
  - [ ] Reader text exists.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No outline accessibility exists.
- **Arabic and RTL:** Arrow keys follow screen direction.

### COL-915 Outline in print and export

- **Parent / sub-features:** parent COL-910, children COL-915.1 to COL-915.2
- **What it does:** States what travels.
- **Rules and edge cases:**
  1. A page export can add the outline as a contents list.
  2. Print adds it when chosen (COL-343).
  3. Share links open at a heading when the link names one.
  4. A heading renamed keeps the link by heading id.
  5. A deleted heading opens the page top.
  6. A test asserts that renames keep links.
- **Data:** heading ids.
- **API and events:** none.
- **UI:** a contents option.
- **Repo placement:** `packages/core/src/outline/portability.ts` (new).
- **Dependencies:** COL-910, COL-343, COL-840
- **Acceptance:**
  - [ ] Contents optional.
  - [ ] Heading ids keep links.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [ ] No heading link exists.
- **Arabic and RTL:** Contents list keeps direction.
