# 06.282 Page designer: a page whose own style the user takes from another page

**Status:** reachable - `packages/core/src/design-tokens/index.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Giving one block's settings to another is DSG-8600, page style and covers are DSG-21900, and styles come from `packages/core/src/design-tokens/index.ts`.

### DSG-28200 A page whose own style the user takes from another page

- **Parent / sub-features:** child of DSG-21900, children DSG-28200.1 (the style), DSG-28200.2 (the user), DSG-28200.3 (limits)
- **What it does:** Copies another page's own style onto a page and leaves its blocks and words alone, and never takes the other page's content.
- **Rules and edge cases:**
  - 1. A copied style changes the page's own colours, text sizes and spacing, on the rule in DSG-21900.
  - 2. The app never copies the other page's own blocks or words, on the rule in DSG-28204.
  - 3. A user who takes a style sees what it will change before it lands, on the rule in DSG-28200.
  - 4. The app never takes a style from a page the user cannot see, on the rule in DSG-6600.
  - 5. A user who takes a style from a page with a cover picture keeps their own cover, on the rule in DSG-28200.
  - 6. The app never counts a taken style as a template, on the rule in DSG-28204.
  - 7. A user who takes a style and then changes one colour sees only that colour change, on the rule in `packages/core/src/design-tokens/index.ts`.
- **Data:** the page's own style.
- **API and events:** none.
- **UI:** the page settings; states: style taken.
- **Repo placement:** `packages/core/src/design-tokens/index.ts` for the page's own style.
- **Dependencies:** DSG-21900.
- **Acceptance:**
  - [ ] Colours, sizes and spacing change.
  - [ ] Content untouched.
  - [ ] Preview first.
  - [ ] Own cover kept.
  - [ ] One colour change only.
- **Test plan:** unit (style path), manual script (take a style from a page with different colours).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/design-tokens/index.ts` holds the page's own style at commit 37105ab and no rule covers taking it from another page.
- **Arabic and RTL:** A taken style keeps the page's own direction, and a right to left page is not turned around by the other page's style.

### DSG-28201 A style taken from a page in another direction

- **Parent / sub-features:** child of DSG-28200, children DSG-28201.1 (the direction), DSG-28201.2 (the user), DSG-28201.3 (limits)
- **What it does:** Takes the colours and spacing of a page in another direction and keeps the user's own direction, and never flips the page.
- **Rules and edge cases:**
  - 1. A style taken from a page in another direction keeps the user's own direction, on the rule in DSG-28200.
  - 2. The app never flips a page's own direction through a taken style, on the rule in DSG-28204.
  - 3. A user who takes such a style sees their own text start where it did, on the rule in DSG-28201.
  - 4. The app never mirrors a page's own images through a taken style, on the rule in DSG-28201.
  - 5. A user who wants the other page's own direction sets it as a separate choice, on the rule in DSG-28200.
  - 6. The app never changes a block's own direction through a taken style, on the rule in DSG-28201.
  - 7. A user who takes a style from a page in their own direction sees no difference in direction, on the rule in DSG-28200.
- **Data:** the page's own style and its direction.
- **API and events:** none.
- **UI:** the page settings; states: style from another direction.
- **Repo placement:** `packages/core/src/design-tokens/index.ts` for the page's own style.
- **Dependencies:** DSG-28200.
- **Acceptance:**
  - [ ] Own direction kept.
  - [ ] Nothing flipped.
  - [ ] Text starts where it did.
  - [ ] Images not mirrored.
  - [ ] Separate direction choice.
- **Test plan:** unit (direction path), manual script (take a style from an English page onto an Arabic one).
- **Sources:** our design.
- **Baseline:** no rule covers a style taken from a page in another direction at commit 37105ab.
- **Arabic and RTL:** This entry is the right to left case itself: an Arabic page keeps its own direction when it takes an English page's style.

### DSG-28202 A style that clashes with a block's own settings

- **Parent / sub-features:** child of DSG-28200, children DSG-28202.1 (the clash), DSG-28202.2 (the user), DSG-28202.3 (limits)
- **What it does:** Keeps a block's own settings where a taken style would override them, and never changes a block the user set by hand.
- **Rules and edge cases:**
  - 1. A block whose own settings the user changed keeps them after a taken style, on the rule in DSG-8600.
  - 2. The app never overrides a block's own settings through a page style, on the rule in DSG-28204.
  - 3. A user who takes a style sees which blocks keep their own settings, on the rule in DSG-28202.
  - 4. The app never counts a kept block as an unstyled one, on the rule in DSG-28202.
  - 5. A user who clears a block's own settings sees it follow the page's style, on the rule in DSG-28200.
  - 6. The app never changes a block's own picture through a taken style, on the rule in DSG-28202.
  - 7. A user who takes a second style sees the same blocks keep their settings, on the rule in DSG-28200.
- **Data:** the page's own style and the blocks' own settings.
- **API and events:** none.
- **UI:** the page; states: style clash.
- **Repo placement:** `packages/core/src/design-tokens/index.ts` for the page's own style.
- **Dependencies:** DSG-28200.
- **Acceptance:**
  - [ ] Own settings kept.
  - [ ] Nothing overridden.
  - [ ] Kept blocks listed.
  - [ ] Cleared block follows.
  - [ ] Same after a second style.
- **Test plan:** unit (clash path), manual script (set one block by hand and take a page style).
- **Sources:** our design.
- **Baseline:** no rule covers a style that clashes with a block's own settings at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-28203 A style the user undoes

- **Parent / sub-features:** child of DSG-28200, children DSG-28203.1 (the undo), DSG-28203.2 (the user), DSG-28203.3 (limits)
- **What it does:** Puts the page's own style back as it was when the user undoes a taken style, and never keeps half of the other page's colours.
- **Rules and edge cases:**
  - 1. An undo after a taken style restores the page's own style, on the rule in DSG-28200.
  - 2. The app never keeps half of a taken style after an undo, on the rule in DSG-28204.
  - 3. A user who undoes sees the page as it was before the style, on the rule in DSG-28203.
  - 4. The app never restores a style the page did not have, on the rule in DSG-28203.
  - 5. A user who changes a colour after taking a style and then undoes sees both go, on the rule in DSG-28200.
  - 6. The app never counts an undone style as a change to the other page, on the rule in DSG-28203.
  - 7. A user who undoes after closing the page still gets the old style, on the rule in `packages/db/src/repos/canvas.ts`.
- **Data:** the page's own style.
- **API and events:** none.
- **UI:** the page settings; states: style undone.
- **Repo placement:** `packages/core/src/design-tokens/index.ts` for the page's own style.
- **Dependencies:** DSG-28200.
- **Acceptance:**
  - [ ] Old style back.
  - [ ] Nothing half kept.
  - [ ] Page as before.
  - [ ] Both changes gone.
  - [ ] Undo after closing works.
- **Test plan:** unit (undo path), manual script (take a style and undo it after closing the page).
- **Sources:** our design.
- **Baseline:** no rule covers a style the user undoes at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-28204 What a taken style never changes

- **Parent / sub-features:** child of DSG-28200, children DSG-28204.1 (the limits), DSG-28204.2 (the user), DSG-28204.3 (limits)
- **What it does:** Keeps a style a change to how one page looks, and never a change to its content, the other page, or who can see either.
- **Rules and edge cases:**
  - 1. A taken style never changes the page's own blocks or their words, on the rule in DSG-28200.
  - 2. A taken style never changes the other page it came from, on the rule in DSG-28204.
  - 3. A taken style never changes the page's own direction, on the rule in DSG-28201.
  - 4. A taken style never changes a block's own settings, on the rule in DSG-28202.
  - 5. A taken style never changes who can see either page, on the rule in DSG-6600.
  - 6. A taken style never changes the page's own cover picture, on the rule in DSG-28200.
  - 7. A taken style never changes what a guest sees beyond the colours and spacing, on the rule in DSG-28204.
- **Data:** none.
- **API and events:** none.
- **UI:** the page settings; states: any taken style.
- **Repo placement:** `packages/core/src/design-tokens/index.ts` for the page's own style.
- **Dependencies:** DSG-28200.
- **Acceptance:**
  - [ ] Blocks kept.
  - [ ] Other page kept.
  - [ ] Direction kept.
  - [ ] Block settings kept.
  - [ ] Cover kept.
- **Test plan:** unit (no stored change beyond the style), manual script (take a style and compare both pages).
- **Sources:** our design.
- **Baseline:** no rule covers what a taken style never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
