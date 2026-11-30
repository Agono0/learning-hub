# 02.03 Editing mechanics

How it feels to type, select, move and convert. These entries are where a block editor is won or lost: a missing Enter rule or a broken paste makes the whole product feel wrong.

AppFlowy evidence labels follow the research legend (verified, proposal, unknown) and come from its public guides and changelog. Acceptance lines are Learning HUB requirements.

### BLK-030 [ ] Editor state, selection and transactions

Source: Notion, AppFlowy (editor state with a document and transactions; internals not documented, so the design here is ours)
Priority: P0 Effort: L Depends on: BLK-001, BLK-020
Existing code: none
Summary: All edits go through transactions: a list of operations applied atomically, producing an inverse for undo and a patch for sync. The selection is a pair of positions `{ blockId, offset }` and is part of the transaction so undo restores it.
Data model: `Operation = insertBlock | deleteBlock | moveBlock | setProps | setText(range ops) | setType`. `Transaction { ops[], selectionBefore, selectionAfter, origin }`.
UX: invisible, but typing stays responsive and undo does what people expect.
Acceptance:

- Every user action produces exactly one transaction, and `undo` then `redo` returns identical document and selection.
- Applying a transaction twice (from sync replay) is idempotent for set operations and rejected for stale inserts.
- 1,000 sequential typing transactions coalesce into undo steps of about one word each.
  Sub-features:
- [ ] BLK-030.1 Operation types and `applyTransaction` in core.
- [ ] BLK-030.2 Inverse generation tested by random operation sequences.
- [ ] BLK-030.3 Undo stack with coalescing rules (typing within 1 second, same block, same mark state).
- [ ] BLK-030.4 Selection model including multi-block ranges and node selection (a whole block selected, not text).

### BLK-031 [ ] Enter, Backspace, Tab and delete behaviors

Source: Notion, Obsidian (list editing), AppFlowy (Enter splits blocks, indent and outdent, verified at a basic level)
Priority: P0 Effort: M Depends on: BLK-030
Existing code: none
Summary: The key rules. Wrong ones are the top source of editor bug reports in every product, so they are listed as a table and tested one by one.
UX: rules:

- Enter in a paragraph splits it, carrying marks to both halves.
- Enter in an empty list item outdents it, and at depth zero turns it into a paragraph.
- Enter in a heading creates a paragraph below (not another heading).
- Enter inside a code block inserts a newline, and Enter twice at the end on empty lines leaves the block.
- Shift+Enter inserts a soft line break inside the block.
- Backspace at the start of a block merges it into the previous text block, or converts a list item or heading into a paragraph first.
- Backspace on an empty block deletes it and puts the cursor at the end of the previous one.
- Tab indents under the previous sibling when nesting is valid (BLK-006), Shift+Tab outdents.
- Delete at the end of a block pulls the next text block in.
  Acceptance:
- One test per rule above, written as input document, key, expected document and selection.
- A test for each rule with Arabic text and with the document direction set to RTL (Backspace and arrow keys follow logical order).
  Sub-features:
- [ ] BLK-031.1 Keymap table and handlers.
- [ ] BLK-031.2 Merge and split algorithm that preserves marks and refs.
- [ ] BLK-031.3 IME safety: no handler runs while a composition is active (`isComposing`), tested with simulated composition events.
- [ ] BLK-031.4 Mobile soft keyboard Enter behavior matches desktop.

### BLK-032 [ ] Slash menu

Source: Notion (/ menu), AppFlowy (slash menu revamped for discoverability, text and background color options, available on mobile with `@` and `+` menus, verified)
Priority: P0 Effort: M Depends on: BLK-003, BLK-030
Existing code: none
Summary: Typing `/` at the start of a block or after a space opens a filterable list built from the block registry (BLK-003), grouped (Basic, Media, Learning, Layout, Advanced, Embeds). Fuzzy match on label and keywords.
UX: arrow keys and Enter, Escape closes and keeps the typed text. The list shows an icon, the label and a one-line hint. Recent choices float to the top. On touch, a `+` button in the block margin opens the same list as a bottom sheet.
Acceptance:

- `/div` shows Divider first.
- Arabic keywords work: typing the Arabic word for "table" finds the table block.
- A plugin-registered block appears in the menu under its declared group.
- The menu repositions to stay in the viewport and never covers the caret line.
  Sub-features:
- [ ] BLK-032.1 Trigger rules (start of block, after space, not inside code).
- [ ] BLK-032.2 Fuzzy ranking with keyword lists and recents.
- [ ] BLK-032.3 Groups and a section for learning blocks (cards, quizzes, see BLK-080 to BLK-083).
- [ ] BLK-032.4 Touch bottom-sheet version with 44 px targets.
- [ ] BLK-032.5 Color commands in the menu (text color and background for the block or selection).

### BLK-033 [ ] Block handle (plus and drag grip)

Source: Notion, AppFlowy (hover shows a plus to insert and a grip that opens block options, verified)
Priority: P1 Effort: M Depends on: BLK-030
Existing code: `@dnd-kit/core` is already a dependency.
Summary: Hovering a block shows a plus (insert below, Alt-click inserts above) and a grip. Click on the grip opens the block menu: turn into, duplicate, delete, color, copy link, comment, move to page. Drag moves the block.
UX: the handle sits in the margin on the reading-start side (left in LTR, right in RTL). It is always visible on touch for the focused block.
Acceptance:

- The handle follows the hovered block with under 100 ms delay and never overlaps text.
- In RTL the handle appears on the right and the drop indicator animates from the correct side.
- Keyboard users reach the same menu with `Ctrl+/` on the focused block.
  Sub-features:
- [ ] BLK-033.1 Handle component and hover tracking.
- [ ] BLK-033.2 Block menu with the actions above.
- [ ] BLK-033.3 Drag with `@dnd-kit` including auto-scroll at the viewport edge.
  - [ ] BLK-033.3.1 Drop indicator that shows the nesting level (drop as child versus sibling) by horizontal position.
  - [ ] BLK-033.3.2 Drop into a column or out of one.
- [ ] BLK-033.4 Keyboard move: `Alt+Shift+Up` and `Alt+Shift+Down` move the block, announced by an aria-live region.

### BLK-034 [ ] Multi-block selection, copy, cut and paste

Source: Notion, AppFlowy (select several blocks and drag as a group; paste as plain text; paste Markdown converts, paste tables, verified)
Priority: P0 Effort: L Depends on: BLK-030, BLK-009
Existing code: none
Summary: Drag a selection box across blocks or Shift+Click to select ranges. Copy writes three clipboard formats: our internal JSON (lossless), HTML, and Markdown/plain text. Paste prefers internal JSON, then HTML, then Markdown, then text.
UX: `Ctrl+Shift+V` pastes as plain text. Pasting a table from a spreadsheet creates a table block with the header row on when the first row looks like headers. Pasting an image file or an image URL creates an image block (the URL need not end in an extension).
Acceptance:

- Copy three blocks with children and paste into another page: identical structure, new ids, links to other blocks stay valid, and block references to copied blocks inside the selection are rewritten to the copies.
- Pasting HTML from a web page strips scripts, styles, event attributes and `javascript:` URLs.
- Pasting 5 MB of HTML finishes in under 1 second or is refused with a message, never freezes the tab.
  Sub-features:
- [ ] BLK-034.1 Selection UI (box select, Shift range, Ctrl toggle, select all in block, then select all in page).
- [ ] BLK-034.2 Clipboard writer with the three formats and a custom MIME type.
- [ ] BLK-034.3 Paste pipeline with an HTML sanitizer (allowlist of tags and attributes, in core, with a hostile-input corpus test).
- [ ] BLK-034.4 Paste as plain text and paste without formatting commands.
- [ ] BLK-034.5 Spreadsheet table paste (TSV and HTML table).

### BLK-035 [ ] Turn into and block conversion

Source: Notion (turn into), AppFlowy (Turn Into converts types and keeps text, verified)
Priority: P1 Effort: M Depends on: BLK-003, BLK-030
Existing code: none
Summary: Any text block converts to another text-holding type keeping runs and children where the target allows. Conversions that lose data (callout with children to heading) ask first or flatten children below the block.
Data model: a conversion table in the registry: for each pair, a function `convert(block) => Block[]`. Defaults: keep text, drop incompatible props, keep id.
Acceptance:

- paragraph to heading and back keeps text and marks.
- A to-do with `checked: true` converted to a bullet and back loses the checked state only if the user chose so (the id keeps the old props in `_prev` for one undo step).
- Converting a callout with 3 children to a paragraph places the children after it, as siblings.
  Sub-features:
- [ ] BLK-035.1 Conversion table and defaults.
- [ ] BLK-035.2 Turn-into menu in the block menu and selection toolbar.
- [ ] BLK-035.3 Markdown shortcuts that convert on typing (`# `, `## `, `- `, `1. `, `[] `, `> `, ` ``` `, `---`, `| `) with undo restoring the typed text.

### BLK-036 [ ] Floating selection toolbar

Source: Notion, AppFlowy (formatting toolbar on selection, cross-block formatting, verified)
Priority: P1 Effort: S Depends on: BLK-021, BLK-022
Existing code: none
Summary: Selecting text shows a toolbar above the selection (below on touch, so it does not clash with the OS menu): turn into, bold, italic, underline, strike, code, link, color, equation, comment, AI actions.
UX: stays visible while the selection spans several blocks; buttons show the active state, mixed state shown as a dash.
Acceptance:

- Toolbar position never leaves the viewport and does not flicker while dragging a selection.
- Button state for a mixed selection is "mixed" and the first click makes it uniform.
- Each button has an accessible name and a tooltip with its shortcut.
  Sub-features:
- [ ] BLK-036.1 Toolbar anchoring and collision handling.
- [ ] BLK-036.2 Mixed-state computation over a multi-block range.
- [ ] BLK-036.3 Touch placement and size.

### BLK-037 [ ] Context menu

Source: Notion, AppFlowy (revamped right-click menu with paste as plain text and Ask AI, verified)
Priority: P2 Effort: S Depends on: BLK-034
Existing code: none
Summary: Right-click (long-press on touch) on text, a block or an image opens a menu relevant to the target: cut, copy, paste, paste as plain text, turn into, comment, copy block link, ask AI.
Acceptance:

- The native menu is replaced only inside the editor and only when text or a block is under the pointer, so spellcheck suggestions remain reachable (a "More" entry opens the native menu where the browser allows it).
- Menu items are keyboard reachable.
  Sub-features:
- [ ] BLK-037.1 Menu component and target detection.
- [ ] BLK-037.2 Spellcheck pass-through.

### BLK-038 [ ] Find and replace in page

Source: Obsidian (search in file), AppFlowy (panel with match count, cycling arrows, replace one or all, on mobile too, verified)
Priority: P1 Effort: M Depends on: BLK-001
Existing code: none
Summary: `Ctrl+F` inside the editor opens a find bar that searches the block tree, not just the rendered DOM, so it works with the windowed list (BLK-008.2). Options: match case, whole word, regex. Replace one or all as a single undoable transaction.
Acceptance:

- Count is correct on a 5,000-block page, including blocks that are not currently rendered.
- Replace all is one undo step.
- Arabic search ignores diacritics (tashkeel) unless "match diacritics" is on.
- Regex errors show an inline message and never throw.
  Sub-features:
- [ ] BLK-038.1 Tree search with highlight ranges.
- [ ] BLK-038.2 Find bar UI with next, previous, count and options.
- [ ] BLK-038.3 Replace one and replace all.
- [ ] BLK-038.4 Regex mode with a timeout guard against catastrophic patterns.

### BLK-039 [ ] Undo, redo and auto-format reversal

Source: AppFlowy (undo reverts auto-formatting, verified), Notion
Priority: P0 Effort: M Depends on: BLK-030
Existing code: none
Summary: Undo history is per page and per device. After an automatic conversion (Markdown shortcut, link detection, smart quotes), the first undo restores what the user typed.
Acceptance:

- Type `# ` then Undo once: the text `# ` is back as a paragraph.
- Undo after a paste restores the pre-paste document and selection.
- History survives switching pages and back within a session, and is cleared on reload (stated in the UI help, not hidden).
  Sub-features:
- [ ] BLK-039.1 Auto-format reversal marker on transactions.
- [ ] BLK-039.2 Per-page history store with a memory cap (200 steps).
- [ ] BLK-039.3 Remote changes do not enter the local undo stack (collaboration rule, COL area).

## Research input

`../research/obsidian-inventory-16-commands-hotkeys.md` (Obsidian commands and hotkeys) informs BLK-030 to BLK-039 and the command palette. Keyboard-layout storage there is inferred, not verified. Requirements for us: every command is addressable by id, shortcuts are rebindable per device, conflicts are shown at bind time, and Arabic keyboard layouts are tested because shortcuts are tied to physical keys on some layouts and to characters on others.
