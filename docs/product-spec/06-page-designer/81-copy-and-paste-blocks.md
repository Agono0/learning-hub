# 06.81 Page designer: copying blocks between pages

Repo checked at commit e8b2e70c. Template: `../00-entry-template.md`. Baseline read from the designer shell and the block registry. Everything below is our design unless a Sources line says otherwise. Duplicating a block is DSG-8002 and layout save is DSG-4900; this covers the clipboard.

### DSG-8100 Copying a block

- **Parent / sub-features:** child of DSG-8002, children DSG-8100.1 (copy), DSG-8100.2 (what it holds), DSG-8100.3 (limits)
- **What it does:** Puts one block on the clipboard so it can be used on another page.
- **Rules and edge cases:**
  - 1. Copy holds the block's kind, its size and its settings, and it does not hold its position.
  - 2. Copy holds one block at a time, and copying a second block replaces the first.
  - 3. The clipboard is the device's own, so a copy is not shared with anyone else.
  - 4. The app never copies a block on its own, including when a page is duplicated (DSG-7400).
  - 5. A test asserts the copy holds settings and not position.
  - 6. A test asserts a second copy replaces the first.
  - 7. A test asserts no automatic copy path exists.
- **Data:** block, block settings.
- **API and events:** none.
- **UI:** the block menu.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-8002.
- **Acceptance:**
  - [ ] Settings held, position not.
  - [ ] One block at a time.
  - [ ] Device clipboard only.
  - [ ] Never automatic.
- **Test plan:** unit (copy contents), integration (copy then paste).
- **Sources:** our design.
- **Baseline:** `[ ]` no copy path.
- **Arabic and RTL:** Not applicable.

### DSG-8101 Pasting into another page

- **Parent / sub-features:** child of DSG-8100, children DSG-8101.1 (paste), DSG-8101.2 (place), DSG-8101.3 (limits)
- **What it does:** Puts the copied block on the page the user is looking at, in a place they can see.
- **Rules and edge cases:**
  - 1. Paste puts the block in the first free cell from the top left of the visible area, in a mirrored layout from the top right.
  - 2. The pasted block keeps the copied size and settings, narrowed where it will not fit.
  - 3. Paste is refused when the page is at its block limit, with one line stating the limit (DSG-7600).
  - 4. Paste never lands on top of another block.
  - 5. A test asserts the place and the narrowing.
  - 6. A test asserts a refusal at the limit.
  - 7. A test asserts no overlap.
- **Data:** block, block settings.
- **API and events:** none.
- **UI:** the page grid.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-8100.
- **Acceptance:**
  - [ ] Placed in view.
  - [ ] Size narrowed to fit.
  - [ ] Refused at the limit.
  - [ ] No overlap.
- **Test plan:** unit (placement), integration (paste at limit).
- **Sources:** our design.
- **Baseline:** `[ ]` no paste path.
- **Arabic and RTL:** Placement mirrors.

### DSG-8102 A block pasted on a page that cannot run it

- **Parent / sub-features:** child of DSG-8101, children DSG-8102.1 (unknown), DSG-8102.2 (message), DSG-8102.3 (limits)
- **What it does:** Handles a copied block whose kind this app does not have, since a clipboard outlives an app version.
- **Rules and edge cases:**
  - 1. A paste of a block kind the app does not know is refused with one line stating the kind cannot be added here.
  - 2. The app never pastes a block it cannot draw and never substitutes another kind.
  - 3. The clipboard is not cleared by a refusal, so the user can paste elsewhere.
  - 4. The line names no version and no missing feature.
  - 5. A test asserts the refusal and that the clipboard survives.
  - 6. A test asserts no substitution.
  - 7. A test asserts no version string in the line.
- **Data:** block kind.
- **API and events:** none.
- **UI:** the page grid.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-8101.
- **Acceptance:**
  - [ ] Refused clearly.
  - [ ] Clipboard kept.
  - [ ] No substitute.
  - [ ] No version named.
- **Test plan:** unit (unknown kind), integration (paste).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for an unknown kind.
- **Arabic and RTL:** The line is translated.

### DSG-8103 Pasting text into a text block

- **Parent / sub-features:** child of DSG-8100, children DSG-8103.1 (text), DSG-8103.2 (format), DSG-8103.3 (limits)
- **What it does:** Keeps pasted text from bringing formatting the block cannot hold.
- **Rules and edge cases:**
  - 1. Text pasted into a text block arrives as plain text, with paragraphs where the source had blank lines.
  - 2. Formatting from the source is dropped, and the block's own formatting applies.
  - 3. The app never fetches an image or a file from pasted content.
  - 4. A paste that would exceed the block's text limit is refused with one line stating the limit.
  - 5. A test asserts plain text arrives.
  - 6. A test asserts no fetch is made.
  - 7. A test asserts the refusal at the limit.
- **Data:** block text.
- **API and events:** none.
- **UI:** the text block.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-8100.
- **Acceptance:**
  - [ ] Plain text.
  - [ ] Paragraphs kept.
  - [ ] Nothing fetched.
  - [ ] Limit enforced.
- **Test plan:** unit (paste text), integration (limit).
- **Sources:** our design.
- **Baseline:** `[ ]` paste rules for text unstated.
- **Arabic and RTL:** Pasted text keeps its own direction.

### DSG-8104 What the clipboard does not promise

- **Parent / sub-features:** child of DSG-8100, children DSG-8104.1 (no history), DSG-8104.2 (wording), DSG-8104.3 (limits)
- **What it does:** Keeps the app from keeping a clipboard history the user did not ask for.
- **Rules and edge cases:**
  - 1. The app keeps no clipboard history and no record of what was copied.
  - 2. The clipboard is not synced between the user's devices by the app.
  - 3. No copy says a block is copied to a library, a collection or a saved list.
  - 4. The help states that a copy holds one block and goes to the device's clipboard, in one sentence.
  - 5. Wording is checked by the prohibited terms test used in this folder.
  - 6. A test asserts no history store exists.
  - 7. A test asserts no sync path exists.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-8100.
- **Acceptance:**
  - [ ] No history.
  - [ ] No sync.
  - [ ] No library wording.
  - [ ] Scope stated.
- **Test plan:** copy review, unit (no store).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
