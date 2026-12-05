# 06.34 Page designer: text editing inside blocks

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/components/dashboard/widgets.tsx`, `apps/web/app/globals.css` and `packages/core/src/design-tokens/index.ts`. Everything below is our design unless a Sources line says otherwise.

### DSG-3400 Editing text in place

- **Parent / sub-features:** child of DSG-100, children DSG-3400.1 (entry), DSG-3400.2 (state), DSG-3400.3 (limits)
- **What it does:** Lets a user type into a text block where it sits, without a separate editor panel or a mode switch that hides the page around it.
- **Rules and edge cases:**
  - 1. A double click or enter on a focused text block starts editing at the pointer or at the caret position.
  - 2. Escape leaves editing and keeps the text, and the block stays focused so keyboard work can continue.
  - 3. Editing never moves the block or changes its size, even when the text grows.
  - 4. The page stays visible and other blocks stay readable while editing.
  - 5. A read only reader gets no editable state at all, rather than a disabled field.
  - 6. Editing a block that another person is editing shows their presence once, without a lock (DSG-3404).
  - 7. Every text change is part of the same local draft as layout changes, so one recovery path covers both (DSG-3001).
- **Data:** block text, editing session.
- **API and events:** none.
- **UI:** in place editing with a caret and no panel.
- **Repo placement:** block renderer, designer canvas.
- **Dependencies:** DSG-100, DSG-3001.
- **Acceptance:**
  - [ ] Enter or double click starts editing.
  - [ ] Escape keeps the text.
  - [ ] Block never moves or resizes while typing.
  - [ ] No editable state for readers.
- **Test plan:** UI (edit each text block type), a11y (keyboard only pass).
- **Sources:** our design.
- **Baseline:** `[~]` `widgets.tsx` renders widget content; in place text editing is not confirmed.
- **Arabic and RTL:** Caret and selection follow the text direction; the block never flips while typing.

### DSG-3401 Inline formatting, and its limits

- **Parent / sub-features:** child of DSG-3400, children DSG-3401.1 (marks), DSG-3401.2 (paste), DSG-3401.3 (limits)
- **What it does:** Offers a small set of inline marks that survive a paste and a translation, and refuses the rest rather than half supporting them.
- **Rules and edge cases:**
  - 1. The supported marks are bold, italic, strikethrough, inline code and a link. Nothing else is offered.
  - 2. Paste from a rich source keeps those five marks and drops colour, font, size and alignment, with one line saying what was dropped.
  - 3. A link must be an absolute http or https URL or an internal page reference; anything else is refused with a message.
  - 4. Marks are stored as structure, not as pasted HTML, so a style change in the theme applies to them.
  - 5. Bold and italic render with the page's own font weights, so a theme without a bold weight shows a heavier weight and not a fake outline.
  - 6. Code spans never wrap the whole block; a block that is entirely code is a code block, not a text block with code marks.
  - 7. Unsupported paste content is dropped silently except for the one line summary, so pasting is not a negotiation.
- **Data:** text with inline marks.
- **API and events:** none.
- **UI:** a small formatting bar shown on selection.
- **Repo placement:** text model, block renderer.
- **Dependencies:** DSG-3400, DSG-200.
- **Acceptance:**
  - [ ] Five marks only.
  - [ ] Paste keeps marks, drops styling, says so once.
  - [ ] Link validation with a message.
  - [ ] Marks stored as structure.
- **Test plan:** UI (paste from a word processor), unit (link validation), visual check with a theme lacking a bold weight.
- **Sources:** our design.
- **Baseline:** `[ ]` no inline formatting model.
- **Arabic and RTL:** Marks are direction neutral; a link's URL stays LTR inside RTL text with a bidi isolate.

### DSG-3402 Lists, quotes and code in a page

- **Parent / sub-features:** child of DSG-3400, children DSG-3402.1 (blocks), DSG-3402.2 (nesting), DSG-3402.3 (limits)
- **What it does:** Provides a few structural block types so a page can hold a list or a quotation without a formatting free for all.
- **Rules and edge cases:**
  - 1. The structural types are: bulleted list, numbered list, quote and code block.
  - 2. Lists nest to three levels and the marker changes per level, with no user chosen marker.
  - 3. A numbered list keeps its own numbering when blocks are reordered around it, and restarts only when the user asks.
  - 4. A quote block carries an optional attribution line that is plain text, not a person reference.
  - 5. A code block keeps whitespace exactly, never wraps by default and has a copy action.
  - 6. Converting between a text block and a list keeps the text and the inline marks, and the conversion is one undo step.
  - 7. A code block has no syntax highlighting choice; it renders monospace with the theme's code colours.
- **Data:** block type plus text.
- **API and events:** none.
- **UI:** block type controls on the block menu.
- **Repo placement:** block model, block renderer.
- **Dependencies:** DSG-3401.
- **Acceptance:**
  - [ ] Four structural types.
  - [ ] Three nesting levels.
  - [ ] Numbering survives reorder.
  - [ ] Code block preserves whitespace and offers copy.
- **Test plan:** UI (nest, reorder, convert), unit (whitespace preservation).
- **Sources:** our design.
- **Baseline:** `[ ]` no structural block types.
- **Arabic and RTL:** List markers mirror to the right in RTL; code blocks stay LTR with a bidi isolate.

### DSG-3403 Text editing and the page language

- **Parent / sub-features:** child of DSG-3400, children DSG-3403.1 (direction), DSG-3403.2 (mixed), DSG-3403.3 (limits)
- **What it does:** Keeps typed text readable in a page whose language differs from what the user is typing, without the user setting direction by hand.
- **Rules and edge cases:**
  - 1. A block's base direction comes from the page language setting (DSG-1700) and can be overridden per block to match the content.
  - 2. A paragraph with mixed scripts is rendered with per paragraph direction detection, so an Arabic sentence in an English page reads correctly.
  - 3. Numbers, URLs and code spans inside RTL text are isolated so they do not reorder the surrounding words.
  - 4. The user can force a paragraph's direction from the block menu, and the override is visible as a small marker.
  - 5. Direction detection never changes the stored text, only the rendering.
  - 6. A list marker follows the direction of its list, not of the paragraph above it.
  - 7. Copying text out of the app keeps the original characters and does not insert direction marks.
- **Data:** block direction override.
- **API and events:** none.
- **UI:** a direction control in the block menu with a marker when overridden.
- **Repo placement:** block renderer, text model.
- **Dependencies:** DSG-3400, DSG-1700.
- **Acceptance:**
  - [ ] Base direction from the page, override per block.
  - [ ] Per paragraph detection.
  - [ ] Numbers and URLs isolated.
  - [ ] Copy inserts no invisible marks.
- **Test plan:** visual check of mixed script paragraphs, unit (copy output characters).
- **Sources:** our design.
- **Baseline:** `[ ]` no direction override.
- **Arabic and RTL:** This entry is the RTL rule set; every case is checked in both directions.

### DSG-3404 Two people typing in one block

- **Parent / sub-features:** child of DSG-3400, children DSG-3404.1 (presence), DSG-3404.2 (merge), DSG-3404.3 (limits)
- **What it does:** Lets two people edit the same page without blocking each other, and keeps both people's words when they touch the same block.
- **Rules and edge cases:**
  - 1. Editing is per block: two people editing different blocks never conflict.
  - 2. Two people editing the same block see each other's presence in the block header, with a caret position when the platform supports it.
  - 3. A same block conflict keeps both versions and marks the block as conflicted for one action by an editor (DSG-3405).
  - 4. Presence is shown only for people with edit rights on the page, and only while they are actually in the block.
  - 5. Presence disappears within 10 seconds of a person leaving the block or losing focus.
  - 6. No typing is ever blocked, and no lock is taken on a block.
  - 7. Presence is never shown on a guest page or a shared display.
- **Data:** presence records per block.
- **API and events:** presence events.
- **UI:** a presence line in the block header.
- **Repo placement:** designer canvas, presence service.
- **Dependencies:** DSG-3400, DSG-2000.
- **Acceptance:**
  - [ ] Per block editing.
  - [ ] Presence in the block header only.
  - [ ] Clears within 10 seconds.
  - [ ] Never on guest pages.
- **Test plan:** manual script (two accounts editing one page), integration (presence expiry).
- **Sources:** our design.
- **Baseline:** `[ ]` no presence.
- **Arabic and RTL:** Presence names keep their own direction; the header line is translated.

### DSG-3405 Settling a conflicted block

- **Parent / sub-features:** child of DSG-3400, children DSG-3405.1 (view), DSG-3405.2 (choice), DSG-3405.3 (limits)
- **What it does:** Shows both versions of a block that two people changed at once and lets an editor choose, rather than picking one silently.
- **Rules and edge cases:**
  - 1. A conflicted block shows a marker and opens a view with both versions side by side, each with its author and time.
  - 2. An editor chooses one version, or merges by editing a combined text, and the choice is one action.
  - 3. The version not chosen is kept in page history, not discarded, so it can be recovered.
  - 4. A conflict is never resolved automatically on load, on save or on a timer.
  - 5. Until it is settled, the block renders the version from the most recent save and says it is conflicted.
  - 6. A reader sees the rendered version without the conflict marker; only editors see it.
  - 7. Settling a conflict records the settlement in page history with both authors named.
- **Data:** both versions with authors and times.
- **API and events:** none.
- **UI:** a conflict view with two panes and a settle action.
- **Repo placement:** text model, page history.
- **Dependencies:** DSG-3404, DSG-3200.
- **Acceptance:**
  - [ ] Both versions shown with author and time.
  - [ ] Choose or merge in one action.
  - [ ] Unchosen version kept in history.
  - [ ] Never auto resolved.
- **Test plan:** integration (simulate a conflict), UI (merge path), permission test (reader view).
- **Sources:** our design.
- **Baseline:** `[ ]` no conflict handling.
- **Arabic and RTL:** Each pane renders in its own direction; author names keep theirs.

### DSG-3406 What text editing does not do

- **Parent / sub-features:** child of DSG-3400, children DSG-3406.1 (no generation), DSG-3406.2 (no autocorrect), DSG-3406.3 (review)
- **What it does:** States that the editor types what the user types, with no generated text, no silent autocorrect and no rewriting of the user's words.
- **Rules and edge cases:**
  - 1. The editor never inserts generated text, suggestions or completions into a block.
  - 2. No autocorrect, autocomplete or auto capitalisation is applied to any language, including Arabic.
  - 3. Smart quotes and dashes are not inserted; the characters typed are the characters stored.
  - 4. Spelling is not checked, and no squiggle appears under a word.
  - 5. Text is never rewritten when a page language changes.
  - 6. The help text says all of this in one sentence.
  - 7. A test asserts the text input path calls no transformation service.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in the block menu help.
- **Repo placement:** text model, strings file.
- **Dependencies:** DSG-3400.
- **Acceptance:**
  - [ ] No generation or completion.
  - [ ] No autocorrect or smart punctuation.
  - [ ] No spelling check.
  - [ ] Input path test enforces no transformation.
- **Test plan:** unit (input path test), manual script (type in Arabic and English), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated; the same promise is kept for Arabic input.
