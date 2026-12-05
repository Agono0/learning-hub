# 06.365 Page designer: a block the user folds away under a heading

**Status:** reachable - `packages/core/src/a11y.ts` exists and the import graph reaches it; `packages/core/tests/a11y-wcag.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A block the user marks so a reader notices is DSG-34500, a page a reader hears with a screen reader is DSG-35800, and page blocks live in `packages/db/src/repos/canvas.ts`.

### DSG-36500 A block the user folds away under a heading

- **Parent / sub-features:** child of DSG-34500, children DSG-36500.1 (the fold), DSG-36500.2 (the user), DSG-36500.3 (limits)
- **What it does:** Puts a long block under a heading a reader can fold away, and never hides the heading itself.
- **Rules and edge cases:**
  - 1. A long block folds away under its own heading, on the rule in DSG-34500.
  - 2. The app never hides the heading itself, on the rule in DSG-36504.
  - 3. A user who folds one sees which blocks sit under it, on the rule in DSG-36500.
  - 4. The app never changes the folded block's own words, on the rule in DSG-36500.
  - 5. A reader who opens it sees the whole block, on the rule in DSG-36502.
  - 6. The app never counts a folded block as a deleted one, on the rule in DSG-36504.
  - 7. A user who unfolds it sees the page as before, on the rule in DSG-36501.
- **Data:** the page's own block order.
- **API and events:** none.
- **UI:** the block editor; states: folded.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-34500.
- **Acceptance:**
  - [ ] Fold works.
  - [ ] Heading stays.
  - [ ] Blocks listed.
  - [ ] Words kept.
  - [ ] Unfold restores.
- **Test plan:** unit (fold path), manual script (fold a five block section and open it).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` stores page blocks at commit 37105ab and no rule covers folding blocks under a heading.
- **Arabic and RTL:** The fold control sits on the reader's own side of the heading.

### DSG-36501 A fold a reader opens on a phone

- **Parent / sub-features:** child of DSG-36500, children DSG-36501.1 (the open), DSG-36501.2 (the reader), DSG-36501.3 (limits)
- **What it does:** Opens a folded block on a phone without moving the reader's own place, and never jumps the page to the top.
- **Rules and edge cases:**
  - 1. Opening a fold on a phone keeps the reader's place, on the rule in DSG-34500.
  - 2. The app never jumps the page to the top on an open, on the rule in DSG-36504.
  - 3. A reader who opens it sees the heading still above, on the rule in DSG-36501.
  - 4. The app never changes the reader's own zoom for the open, on the rule in DSG-36501.
  - 5. A reader who scrolls on sees the next block, on the rule in DSG-36500.
  - 6. The app never counts the open as a page load, on the rule in DSG-36504.
  - 7. A reader who closes it again sees the same place, on the rule in DSG-36501.
- **Data:** the page's own block order.
- **API and events:** none.
- **UI:** the page on a phone; states: fold open.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-36500.
- **Acceptance:**
  - [ ] Place kept.
  - [ ] No jump.
  - [ ] Heading above.
  - [ ] Zoom kept.
  - [ ] Closing keeps place.
- **Test plan:** unit (open path), manual script (open a fold halfway down a page on a phone).
- **Sources:** our design.
- **Baseline:** no rule covers a fold opened on a phone at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-36502 A fold a reader hears with a screen reader

- **Parent / sub-features:** child of DSG-36500, children DSG-36502.1 (the reader), DSG-36502.2 (the reader), DSG-36502.3 (limits)
- **What it does:** Tells a screen reader whether a folded block is open or closed, and never skips the heading on the way in.
- **Rules and edge cases:**
  - 1. A screen reader hears whether a fold is open or closed, on the rule in DSG-35800.
  - 2. The app never skips the heading on the way into a fold, on the rule in DSG-36504.
  - 3. A reader who hears it gets the state in plain words, on the rule in DSG-36502.
  - 4. The app never changes the block's own words for the reader, on the rule in DSG-36502.
  - 5. A reader who moves on hears the next heading, on the rule in DSG-36500.
  - 6. The app never counts a closed fold as empty content, on the rule in DSG-36504.
  - 7. A reader who opens it hears the block from its first line, on the rule in DSG-36502.
- **Data:** the page's own block order.
- **API and events:** none.
- **UI:** the page; states: fold read aloud.
- **Repo placement:** `packages/core/src/a11y.ts` for reader state.
- **Dependencies:** DSG-36500.
- **Acceptance:**
  - [ ] State spoken.
  - [ ] Heading first.
  - [ ] Plain words.
  - [ ] Words kept.
  - [ ] Opens at first line.
- **Test plan:** unit (reader path), manual script (read a folded page with a screen reader).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/a11y.ts` covers reader state at commit 37105ab and no rule covers a fold read aloud.
- **Arabic and RTL:** The state is spoken in the reader's own language.

### DSG-36503 A fold whose own heading the user changes

- **Parent / sub-features:** child of DSG-36500, children DSG-36503.1 (the heading), DSG-36503.2 (the user), DSG-36503.3 (limits)
- **What it does:** Keeps a fold closed when its heading is renamed, and never opens it by surprise.
- **Rules and edge cases:**
  - 1. A renamed heading keeps its fold closed, on the rule in DSG-34500.
  - 2. The app never opens a fold because its heading changed, on the rule in DSG-36504.
  - 3. A user who renames one sees the new heading in plain words, on the rule in DSG-36503.
  - 4. The app never changes the blocks under it for the rename, on the rule in DSG-36503.
  - 5. A reader who looks sees the new heading with the same state, on the rule in DSG-36500.
  - 6. The app never counts the rename as a new section, on the rule in DSG-36504.
  - 7. A user who renames it back sees the earlier heading again, on the rule in DSG-36503.
- **Data:** the page's own block order.
- **API and events:** none.
- **UI:** the block editor; states: heading renamed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-36500.
- **Acceptance:**
  - [ ] Fold stays closed.
  - [ ] Nothing opens.
  - [ ] New heading shown.
  - [ ] Blocks kept.
  - [ ] Renaming back works.
- **Test plan:** unit (rename path), manual script (rename a closed section's heading).
- **Sources:** our design.
- **Baseline:** no rule covers a fold whose heading is renamed at commit 37105ab.
- **Arabic and RTL:** The heading reads in its own language and direction.

### DSG-36504 What a fold never changes

- **Parent / sub-features:** child of DSG-36500, children DSG-36504.1 (the limits), DSG-36504.2 (the reader), DSG-36504.3 (limits)
- **What it does:** Keeps a fold a way a reader reads a page, and never a change to the page's own words, order or print.
- **Rules and edge cases:**
  - 1. A fold never changes the page's own words, on the rule in DSG-36504.
  - 2. A fold never changes the page's own block order, on the rule in DSG-36504.
  - 3. A fold never changes what a reader's own search finds, on the rule in DSG-36504.
  - 4. A fold never changes the page's own tokens, on the rule in DSG-28200.
  - 5. A fold never changes the printed sheet's own blocks, on the rule in DSG-32700.
  - 6. A fold never changes another block's own words, on the rule in DSG-36504.
  - 7. A fold never changes the page's own name, on the rule in DSG-36504.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any fold.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-36500.
- **Acceptance:**
  - [ ] Words kept.
  - [ ] Order kept.
  - [ ] Search kept.
  - [ ] Print kept.
  - [ ] Name kept.
- **Test plan:** unit (no stored change), manual script (fold a section and compare the page and its print).
- **Sources:** our design.
- **Baseline:** no rule covers what a fold never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
