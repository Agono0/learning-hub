# 06.265 Page designer: a block whose own settings the user resets

**Status:** reachable - `packages/core/src/design-tokens/index.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Block data lives in `packages/db/src/repos/canvas.ts`, block level design controls are DSG-15000, and a block the user locks is DSG-16300.

### DSG-26500 A block whose own settings the user resets

- **Parent / sub-features:** child of DSG-15000, children DSG-26500.1 (the reset), DSG-26500.2 (the user), DSG-26500.3 (limits)
- **What it does:** Puts one block's own settings back to the defaults its kind ships with, and never touches the block's text or its place on the page.
- **Rules and edge cases:**
  - 1. A reset returns the block's own settings to the defaults its kind ships with, on the rule in DSG-15000.
  - 2. A reset never changes the block's own text, on the rule in DSG-26504.
  - 3. A user who resets a block sees the defaults in the settings panel at once, on the rule in DSG-26500.
  - 4. The app never resets a block without the user choosing to, on the rule in DSG-26504.
  - 5. A block the user has locked cannot be reset until the lock is lifted, on the rule in DSG-16300.
  - 6. The app never resets a block whose own settings came from another block, on the rule in DSG-26501.
  - 7. A user who resets a block keeps the page's own history entry for it, on the rule in `packages/db/src/repos/canvas.ts`.
- **Data:** the block's own settings, stored through `packages/db/src/repos/canvas.ts`.
- **API and events:** none.
- **UI:** the block settings panel; states: reset offered, reset done.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own settings.
- **Dependencies:** DSG-15000.
- **Acceptance:**
  - [ ] Defaults return.
  - [ ] Text kept.
  - [ ] Panel shows the defaults.
  - [ ] Locked block refused.
  - [ ] History entry kept.
- **Test plan:** unit (reset path), manual script (reset a block's settings and read the text).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds a block's own settings at commit 37105ab and no rule covers a reset to the kind's defaults.
- **Arabic and RTL:** The defaults a reset returns include the block's own direction, so a reset in a right to left page keeps that direction.

### DSG-26501 A reset on a block whose settings came from another

- **Parent / sub-features:** child of DSG-26500, children DSG-26501.1 (the inherited), DSG-26501.2 (the user), DSG-26501.3 (limits)
- **What it does:** Refuses a reset on a block whose own settings were copied from another block, and never leaves the block half reset.
- **Rules and edge cases:**
  - 1. A block whose own settings came from another block is not reset by one action, on the rule in DSG-26500.
  - 2. The app never applies half of a reset to such a block, on the rule in DSG-26504.
  - 3. A user who resets such a block sees the plain line that its settings came from elsewhere, on the rule in DSG-26501.
  - 4. The app never breaks the link to the block it copied from through a reset, on the rule in DSG-15000.
  - 5. A user who resets the block it copied from sees both blocks change together, on the rule in DSG-26501.
  - 6. The app never counts a refused reset as a change to the page, on the rule in `packages/db/src/repos/canvas.ts`.
  - 7. A user who wants the defaults anyway clears the copied settings first, on the rule in DSG-26500.
- **Data:** the block's own settings and their source.
- **API and events:** none.
- **UI:** the block settings panel; states: reset refused.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own settings.
- **Dependencies:** DSG-26500.
- **Acceptance:**
  - [ ] Reset refused.
  - [ ] Nothing half done.
  - [ ] Plain line shown.
  - [ ] Link kept.
  - [ ] Clearing first works.
- **Test plan:** unit (inherited path), manual script (reset a block whose settings came from another).
- **Sources:** our design.
- **Baseline:** no rule covers a reset on a block whose settings came from another at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-26502 A reset the user undoes

- **Parent / sub-features:** child of DSG-26500, children DSG-26502.1 (the undo), DSG-26502.2 (the user), DSG-26502.3 (limits)
- **What it does:** Brings back the settings a reset replaced when the user undoes it, and never brings back settings the block did not have.
- **Rules and edge cases:**
  - 1. An undo after a reset restores the settings the block had before, on the rule in DSG-26500.
  - 2. The app never restores a setting the block did not have, on the rule in DSG-26504.
  - 3. A user who undoes a reset after closing the panel still gets the old settings, on the rule in `packages/db/src/repos/canvas.ts`.
  - 4. The app never counts the undo as a second reset, on the rule in DSG-26502.
  - 5. A user who undoes a reset twice sees the block settle on its first settings, on the rule in DSG-26500.
  - 6. The app never restores a lock the user lifted before the reset, on the rule in DSG-16300.
  - 7. A user who undoes a reset on a shared page leaves the other person's own view as it was, on the rule in DSG-26502.
- **Data:** the block's own settings and the prior set.
- **API and events:** none.
- **UI:** the block settings panel; states: reset undone.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own settings.
- **Dependencies:** DSG-26500.
- **Acceptance:**
  - [ ] Old settings return.
  - [ ] Nothing invented.
  - [ ] Undo after closing works.
  - [ ] Not counted as a reset.
  - [ ] Lock stays lifted.
- **Test plan:** unit (undo path), manual script (reset a block and undo after closing the panel).
- **Sources:** our design.
- **Baseline:** no rule covers a reset the user undoes at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-26503 A reset on several blocks at once

- **Parent / sub-features:** child of DSG-26500, children DSG-26503.1 (the batch), DSG-26503.2 (the user), DSG-26503.3 (limits)
- **What it does:** Resets the settings of several selected blocks in one action, and never resets a block of a kind the user did not select.
- **Rules and edge cases:**
  - 1. A user who selects several blocks and resets them resets each one's own settings, on the rule in DSG-26500.
  - 2. The app never resets a block the user did not select, on the rule in DSG-26504.
  - 3. A user who selects blocks of two kinds sees each kind's own defaults applied, on the rule in DSG-26503.
  - 4. The app never counts the batch as one change per block in the page's history, on the rule in `packages/db/src/repos/canvas.ts`.
  - 5. A user who includes a locked block in the selection sees it skipped with a plain count, on the rule in DSG-16300.
  - 6. The app never resets a block whose own settings came from another in a batch, on the rule in DSG-26501.
  - 7. A user who undoes the batch gets every block's old settings back, on the rule in DSG-26502.
- **Data:** the selected blocks' own settings.
- **API and events:** none.
- **UI:** the block settings panel; states: several selected.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own settings.
- **Dependencies:** DSG-26500.
- **Acceptance:**
  - [ ] Each kind's defaults.
  - [ ] Nothing unselected touched.
  - [ ] Skipped blocks counted.
  - [ ] One history entry.
  - [ ] Undo restores all.
- **Test plan:** unit (batch path), manual script (reset three selected blocks of two kinds).
- **Sources:** our design.
- **Baseline:** no rule covers a reset on several blocks at once at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-26504 What a reset never changes

- **Parent / sub-features:** child of DSG-26500, children DSG-26504.1 (the limits), DSG-26504.2 (the user), DSG-26504.3 (limits)
- **What it does:** Keeps a reset a change to one block's own settings, and never a change to the page's content, its layout, or another person's work.
- **Rules and edge cases:**
  - 1. A reset never changes a block's own text or the words in it, on the rule in DSG-26500.
  - 2. A reset never moves a block to another place on the page, on the rule in DSG-15000.
  - 3. A reset never changes the page's own background or its tokens, on the rule in `packages/core/src/design-tokens/index.ts`.
  - 4. A reset never changes another block's own settings, on the rule in DSG-26503.
  - 5. A reset never changes what a guest sees of the block beyond its appearance, on the rule in DSG-26500.
  - 6. A reset never changes the block's own link targets or its anchors, on the rule in DSG-26504.
  - 7. A reset never changes the page's own history beyond one entry, on the rule in `packages/db/src/repos/canvas.ts`.
- **Data:** none.
- **API and events:** none.
- **UI:** the block settings panel; states: any reset.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own settings.
- **Dependencies:** DSG-26500.
- **Acceptance:**
  - [ ] Text kept.
  - [ ] Place kept.
  - [ ] Tokens kept.
  - [ ] Other blocks kept.
  - [ ] One history entry.
- **Test plan:** unit (no stored change beyond settings), manual script (reset a block and compare the page before and after).
- **Sources:** our design.
- **Baseline:** no rule covers what a reset never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
