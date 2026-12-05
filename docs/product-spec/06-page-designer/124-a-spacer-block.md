# 06.124 Page designer: a block that only holds space

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Block spacing follows the app's own tokens in `packages/core/src/design-tokens/index.ts`. A page's blocks are DSG-2000 and its spacing rule is DSG-3200.

### DSG-12500 A block with nothing in it

- **Parent / sub-features:** child of DSG-2000, children DSG-12500.1 (the block), DSG-12500.2 (the page), DSG-12500.3 (limits)
- **What it does:** Gives a page a gap between two blocks without an empty text block a user has to type in.
- **Rules and edge cases:**
  - 1. A spacer block holds space and nothing else, and the app never asks for text in it.
  - 2. Its height comes from the app's own steps and the app never lets a user set any height they like.
  - 3. The app never shows a cursor or a placeholder inside a spacer.
  - 4. A spacer keeps its own height in print, on the rule in DSG-6400.
  - 5. The app never counts a spacer as a block with content and never reports one.
  - 6. A spacer at the top of a page is not removed by the app and never collapses.
  - 7. The app never adds a spacer on the user's behalf.
- **Data:** page blocks.
- **API and events:** none.
- **UI:** the page view.
- **Repo placement:** page view.
- **Dependencies:** DSG-2000.
- **Acceptance:**
  - [ ] Holds space only.
  - [ ] App's own heights.
  - [ ] No cursor in it.
  - [ ] Kept in print.
  - [ ] Never added for the user.
- **Test plan:** visual check of a page with two spacers, print preview check.
- **Sources:** our design.
- **Baseline:** `[ ]` no spacer block exists in the page view at commit 37105ab; `packages/core/src/design-tokens/index.ts` carries the app's spacing tokens only.
- **Arabic and RTL:** Direction independent.

### DSG-12501 Two spacers next to each other

- **Parent / sub-features:** child of DSG-12500, children DSG-12501.1 (the gap), DSG-12501.2 (the words), DSG-12501.3 (limits)
- **What it does:** Keeps two spacers from being merged into one and from doubling a gap without the user knowing.
- **Rules and edge cases:**
  - 1. Two spacers side by side stay two blocks and the app never merges them.
  - 2. Their gap adds up and the app never caps it without telling the user.
  - 3. The app never shows a line about a large gap.
  - 4. A user who removes one of the two sees the gap shrink by that spacer's own height.
  - 5. The app never hides a spacer because the page is long.
  - 6. A spacer beside a spacer of another height keeps both heights.
  - 7. The app never treats two spacers as a page break.
- **Data:** page blocks.
- **API and events:** none.
- **UI:** the page view.
- **Repo placement:** page view.
- **Dependencies:** DSG-12500.
- **Acceptance:**
  - [ ] Two blocks kept.
  - [ ] Gap adds up.
  - [ ] No line about it.
  - [ ] Removal shrinks the gap.
  - [ ] Not a page break.
- **Test plan:** visual check of three spacers in a row, unit (block count).
- **Sources:** our design.
- **Baseline:** `[ ]` no spacer block exists in the page view at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-12502 A spacer with a heading under it

- **Parent / sub-features:** child of DSG-12500, children DSG-12502.1 (the spacing), DSG-12502.2 (the move), DSG-12502.3 (limits)
- **What it does:** Keeps a spacer's own gap separate from the spacing a block already carries.
- **Rules and edge cases:**
  - 1. A spacer adds its own gap to the spacing a block carries and the app never merges the two into one figure.
  - 2. Moving a spacer keeps its own height and the app never changes a heading's spacing.
  - 3. The app never sets a heading's spacing to zero beside a spacer.
  - 4. A spacer between two headings adds the same gap on both sides.
  - 5. The app never shows a spacing figure for a spacer.
  - 6. A spacer in a narrow window keeps its own height, on the rule in DSG-12200.
  - 7. The app never scales a spacer with the text size.
- **Data:** page blocks.
- **API and events:** none.
- **UI:** the page view.
- **Repo placement:** page view.
- **Dependencies:** DSG-12500.
- **Acceptance:**
  - [ ] Two gaps kept apart.
  - [ ] Height kept on a move.
  - [ ] Same gap both sides.
  - [ ] No figure shown.
  - [ ] Never scales with text.
- **Test plan:** visual check of headings around a spacer at two text sizes.
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/design-tokens/index.ts` carries spacing tokens at commit 37105ab and no spacer block.
- **Arabic and RTL:** Direction independent.

### DSG-12503 A spacer and the keyboard

- **Parent / sub-features:** child of DSG-12500, children DSG-12503.1 (the cursor), DSG-12503.2 (the move), DSG-12503.3 (limits)
- **What it does:** Lets a keyboard user pass a spacer without landing inside it.
- **Rules and edge cases:**
  - 1. A cursor moving down a page passes a spacer and the app never stops inside it.
  - 2. A spacer takes no text and the app never shows a text field in one.
  - 3. The app never focuses a spacer and never reads one out.
  - 4. A spacer can be moved with the arrow keys, on the rule in DSG-11700.
  - 5. The app never binds a key to adding a spacer.
  - 6. A spacer's own height is announced by the app only when a user selects it.
  - 7. The app never traps a key inside a spacer.
- **Data:** page blocks.
- **API and events:** none.
- **UI:** the page view, keyboard.
- **Repo placement:** page view.
- **Dependencies:** DSG-12500.
- **Acceptance:**
  - [ ] Cursor passes it.
  - [ ] No text field.
  - [ ] Never read out unasked.
  - [ ] Movable by key.
  - [ ] No key trapped.
- **Test plan:** keyboard pass over a page with two spacers.
- **Sources:** our design.
- **Baseline:** `[ ]` no spacer block exists in the page view at commit 37105ab.
- **Arabic and RTL:** Keys are direction free.

### DSG-12504 What a spacer never does

- **Parent / sub-features:** child of DSG-12500, children DSG-12504.1 (no content), DSG-12504.2 (no counts), DSG-12504.3 (limits)
- **What it does:** Keeps a spacer free of content and of anything the app reports about it.
- **Rules and edge cases:**
  - 1. A spacer never holds text, an image or a link.
  - 2. The app never copies a spacer as a block with content.
  - 3. The app never counts spacers and never shows a total height for a page.
  - 4. The app never turns a spacer into a divider and never draws a line in one.
  - 5. The app never reads a spacer as a page break.
  - 6. The app never shows a spacer in a page's outline.
  - 7. The help states in one sentence that a spacer holds a gap and nothing else.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-12500.
- **Acceptance:**
  - [ ] No content.
  - [ ] No counts.
  - [ ] No divider line.
  - [ ] Not a page break.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check the page outline.
- **Sources:** our design.
- **Baseline:** `[ ]` no spacer block exists in the page view at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
