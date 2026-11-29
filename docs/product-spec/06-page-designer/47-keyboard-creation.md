# 06.47 Page designer: adding blocks without a mouse

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from the board, block picker and keyboard handling code. Everything below is our design unless a Sources line says otherwise. Moving and resizing with a keyboard is DSG-102; this covers creating and inserting.

### DSG-4700 Opening the block picker from the keyboard

- **Parent / sub-features:** child of DSG-300, children DSG-4700.1 (shortcut), DSG-4700.2 (navigation), DSG-4700.3 (limits)
- **What it does:** Makes the block picker reachable and usable without a pointer, since adding a block is the first thing a designer does.
- **Rules and edge cases:**
  - 1. One shortcut opens the picker at the current insertion point, and the shortcut is listed in the designer's shortcut help.
  - 2. Arrow keys move through the list, typing filters it by name, and Enter inserts the highlighted block.
  - 3. Escape closes the picker and returns focus to where it was before opening.
  - 4. The picker opens with focus in the filter field, so typing filters immediately.
  - 5. Every block row announces its name and its one line description (DSG-4001).
  - 6. The picker never traps focus, and the page behind it is not reachable while it is open.
  - 7. A test asserts the picker is fully operable with keyboard events alone.
- **Data:** picker state.
- **API and events:** none.
- **UI:** a keyboard reachable picker.
- **Repo placement:** board, block picker.
- **Dependencies:** DSG-300, DSG-4001.
- **Acceptance:**
  - [ ] One shortcut to open.
  - [ ] Arrows, typing and Enter.
  - [ ] Escape restores focus.
  - [ ] No focus trap.
- **Test plan:** keyboard only pass, unit (focus return).
- **Sources:** our design.
- **Baseline:** `[ ]` picker needs a pointer.
- **Arabic and RTL:** Arrow keys follow visual order in RTL; labels translated.

### DSG-4701 Where a keyboard inserted block lands

- **Parent / sub-features:** child of DSG-4700, children DSG-4701.1 (position), DSG-4701.2 (feedback), DSG-4701.3 (limits)
- **What it does:** Decides where a block goes when it is inserted without a pointer, and tells the designer plainly.
- **Rules and edge cases:**
  - 1. With a block selected, the new block is placed after it in reading order; with nothing selected, it is placed at the end of the page.
  - 2. The inserted block is announced once with its position in reading order, such as third of twelve.
  - 3. Focus moves to the new block's settings header, so the designer can continue with the keyboard.
  - 4. Insertion never pushes existing blocks off the page; if the page is at its block limit, the insert is refused with the limit stated (DSG-4100).
  - 5. The new block's size comes from its default, and a resize is a separate keyboard action (DSG-102).
  - 6. Insertion is one undoable step, and undo removes the block and its settings (DSG-4302).
  - 7. A test asserts the insertion position matches reading order in both directions.
- **Data:** insertion position.
- **API and events:** none.
- **UI:** focus on the new block's header.
- **Repo placement:** board, block insertion.
- **Dependencies:** DSG-4700, DSG-4100.
- **Acceptance:**
  - [ ] After selection, or at the end.
  - [ ] Position announced once.
  - [ ] Focus on the new block.
  - [ ] One undoable step.
- **Test plan:** unit (position rules), keyboard pass in RTL.
- **Sources:** our design.
- **Baseline:** `[ ]` no keyboard insertion rules.
- **Arabic and RTL:** Reading order follows the page direction; the announcement is translated.

### DSG-4702 Keyboard only editing of a block's content

- **Parent / sub-features:** child of DSG-4700, children DSG-4702.1 (entry), DSG-4702.2 (exit), DSG-4702.3 (limits)
- **What it does:** Gets a designer into a text block and back out again without a pointer, since a text block is where typing happens.
- **Rules and edge cases:**
  - 1. Enter on a focused text block enters editing at the end of its text, and Escape leaves editing and returns focus to the block.
  - 2. Tab inside a text block inserts nothing and leaves editing, so a designer is never stuck in a block.
  - 3. Shortcuts used inside text (copy, paste, undo) act on the text, and page level shortcuts are not triggered while editing.
  - 4. A block with no text announces that it is empty on entry, once.
  - 5. Leaving a text block saves its content as one undoable step (DSG-4302).
  - 6. A block that fails to save keeps the text in the block with the failure state (DSG-4003).
  - 7. A test asserts Tab leaves editing and page shortcuts are inert while editing.
- **Data:** editing focus state.
- **API and events:** none.
- **UI:** none beyond focus behaviour.
- **Repo placement:** board, block settings.
- **Dependencies:** DSG-4700.
- **Acceptance:**
  - [ ] Enter to edit, Escape to leave.
  - [ ] Tab leaves editing.
  - [ ] Page shortcuts inert while editing.
  - [ ] One undoable save.
- **Test plan:** keyboard pass, unit (shortcut suppression).
- **Sources:** our design.
- **Baseline:** `[ ]` no keyboard entry path.
- **Arabic and RTL:** Text direction follows the block's language; the caret behaves per platform.

### DSG-4703 A keyboard only designer on a shared page

- **Parent / sub-features:** child of DSG-4700, children DSG-4703.1 (limits), DSG-4703.2 (messages), DSG-4703.3 (limits)
- **What it does:** Keeps the keyboard path equal for an editor on a shared page, including when a change is refused.
- **Rules and edge cases:**
  - 1. An editor with edit access can do everything a keyboard designer can on their own page, except rebinding a block to a source (DSG-4203 rule 2).
  - 2. A refused action states the reason in one line that is announced, not only shown.
  - 3. A conflict from another editor is announced once when it happens (DSG-4202).
  - 4. Read only view shows no editing shortcuts at all, rather than shortcuts that fail.
  - 5. The shortcut help lists only the actions available in the current access state.
  - 6. Nothing about the keyboard path requires a pointer for confirmation dialogs.
  - 7. A test asserts the shortcut list changes with the access state.
- **Data:** available shortcut set per state.
- **API and events:** none.
- **UI:** shortcut help filtered by state.
- **Repo placement:** board, sharing, shortcuts.
- **Dependencies:** DSG-4700, DSG-4200.
- **Acceptance:**
  - [ ] Same keyboard path for editors.
  - [ ] Refusals announced.
  - [ ] No editing shortcuts in view only.
  - [ ] Dialogs usable without a pointer.
- **Test plan:** keyboard pass as editor and as viewer, unit (shortcut set).
- **Sources:** our design.
- **Baseline:** `[ ]` no access aware shortcuts.
- **Arabic and RTL:** Shortcut labels translated.

### DSG-4704 What the keyboard path does not cover

- **Parent / sub-features:** child of DSG-4700, children DSG-4704.1 (no pointer features), DSG-4704.2 (wording), DSG-4704.3 (limits)
- **What it does:** Names the few designer actions that still need a pointer, so the limits are stated rather than discovered.
- **Rules and edge cases:**
  - 1. Three actions still need a pointer: free positioning of a block at an arbitrary spot, resizing by dragging to an arbitrary size, and picking a colour from the colour picker's saturation square.
  - 2. Each of the three has a keyboard alternative that reaches the same result through a value: a position grid, a size in cells, and a colour by hex value.
  - 3. The shortcut help names the three pointer actions and their alternatives.
  - 4. No copy claims the designer is fully operable without a pointer while these three exist.
  - 5. The alternatives are not hidden behind a settings panel, and each is reachable from the block's own settings.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts each of the three pointer actions has a keyboard alternative that produces the same stored value.
- **Data:** alternative actions.
- **API and events:** none.
- **UI:** value fields in block settings.
- **Repo placement:** board, block settings, strings.
- **Dependencies:** DSG-4700.
- **Acceptance:**
  - [ ] Three pointer actions named.
  - [ ] A keyboard alternative for each.
  - [ ] No full operability claim.
  - [ ] Alternatives in block settings.
- **Test plan:** unit (stored value equality), keyboard pass.
- **Sources:** our design.
- **Baseline:** `[ ]` no stated limits.
- **Arabic and RTL:** The help text is translated; hex values stay Latin.
