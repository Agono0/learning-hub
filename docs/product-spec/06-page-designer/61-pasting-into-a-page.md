# 06.61 Page designer: pasting content into a page

Repo checked at commit a668606b. Template: `../00-entry-template.md`. Baseline read from the board code, the clipboard handling in the designer shell and `useConfigDraft`. Everything below is our design unless a Sources line says otherwise. Copy and paste between blocks is DSG-1300s and JSON paste is DSG-605; this covers content arriving from outside the designer.

### DSG-6100 Pasting text into a text block

- **Parent / sub-features:** child of DSG-4700, children DSG-6100.1 (accept), DSG-6100.2 (clean), DSG-6100.3 (limits)
- **What it does:** Takes pasted text as plain text, since formatted text from another app carries sizes and colours the page should not inherit.
- **Rules and edge cases:**
  - 1. Pasted text arrives as plain text, and the block keeps its own style.
  - 2. Line breaks are kept, and paragraphs become separate lines within the one block rather than new blocks.
  - 3. Characters the block's font cannot draw follow DSG-5601, and invisible characters follow DSG-5602.
  - 4. A paste longer than the block's text limit is refused with the limit stated, and nothing is pasted, so the block is not left half filled.
  - 5. The paste never brings a link, an image, a table or a colour with it.
  - 6. A test asserts formatting is dropped and line breaks are kept.
  - 7. A test asserts an over limit paste changes nothing.
- **Data:** block text.
- **API and events:** none.
- **UI:** the text block editor.
- **Repo placement:** board, text block.
- **Dependencies:** DSG-4700.
- **Acceptance:**
  - [ ] Plain text only.
  - [ ] Line breaks kept, one block.
  - [ ] Over limit refused whole.
  - [ ] No link, image, table or colour.
- **Test plan:** unit (paste fixtures), manual check from a word processor.
- **Sources:** our design.
- **Baseline:** `[ ]` no paste rules for text.
- **Arabic and RTL:** Pasted Arabic text takes the block's direction.

### DSG-6101 Pasting content that is mostly a picture

- **Parent / sub-features:** child of DSG-6100, children DSG-6101.1 (refuse), DSG-6101.2 (notice), DSG-6101.3 (limits)
- **What it does:** Handles a paste of an image, a file or a web page fragment, since a page here holds blocks rather than pasted pictures.
- **Rules and edge cases:**
  - 1. Pasting an image does not create an image block, and the app states that a picture has to be added as an image block from the library.
  - 2. Pasting a file does nothing and states that files are not added by pasting.
  - 3. Pasting a web page fragment takes only its text, and every tag, style and link is dropped.
  - 4. A paste containing no text at all, such as a single image, leaves the page unchanged and shows the notice once.
  - 5. The app never fetches an image from a pasted address and never creates a block from a link.
  - 6. A test asserts an image paste creates no block.
  - 7. A test asserts a web fragment arrives as text only.
- **Data:** clipboard content type.
- **API and events:** none.
- **UI:** a notice.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-6100.
- **Acceptance:**
  - [ ] Image paste creates no block.
  - [ ] File paste does nothing.
  - [ ] Web fragment as text only.
  - [ ] Never fetches a pasted address.
- **Test plan:** unit (clipboard types), manual check from a browser.
- **Sources:** our design.
- **Baseline:** `[ ]` no non-text paste rule.
- **Arabic and RTL:** The notice is translated.

### DSG-6102 Pasting a whole block or a page between pages

- **Parent / sub-features:** child of DSG-6100, children DSG-6102.1 (block), DSG-6102.2 (page), DSG-6102.3 (limits)
- **What it does:** Lets a designer move a block or a page's layout into another page without carrying the source page's identity with it.
- **Rules and edge cases:**
  - 1. Pasting a copied block places it with its settings and its position relative to the page, not relative to where the cursor is.
  - 2. A pasted block gets a new id, and the source block is unchanged.
  - 3. A block bound to the source page's data pastes as unbound with the unbound line naming the field (DSG-3800 rule 5), since the target page's source may not have it.
  - 4. Pasting a copied page's blocks into another page places them in order and never pastes the page's name, its sharing or its history.
  - 5. A paste that would exceed the target page's block limit is refused with the limit stated and nothing is pasted.
  - 6. A test asserts a pasted block has a new id and that a bound block pastes unbound.
  - 7. A test asserts a page paste carries no name, sharing or history.
- **Data:** block and page copies.
- **API and events:** none.
- **UI:** the paste action.
- **Repo placement:** designer shell, board.
- **Dependencies:** DSG-6100, DSG-3800.
- **Acceptance:**
  - [ ] New id on paste.
  - [ ] Bound block pastes unbound.
  - [ ] No page name, sharing or history.
  - [ ] Limit respected.
- **Test plan:** unit (paste between pages), integration (paste at the limit).
- **Sources:** our design.
- **Baseline:** `[ ]` no cross page paste rule.
- **Arabic and RTL:** Pasted text keeps its own direction.

### DSG-6103 Pasting into a page you cannot edit

- **Parent / sub-features:** child of DSG-6100, children DSG-6103.1 (access), DSG-6103.2 (clipboard), DSG-6103.3 (limits)
- **What it does:** Keeps a paste from being a way around the page's access rules.
- **Rules and edge cases:**
  - 1. A paste is refused where the designer cannot edit the page, and the paste action is absent rather than disabled.
  - 2. Access is checked at paste time, not when the page was opened (DSG-5803 rule 1).
  - 3. A pasted block never brings its source page's access with it, and the target page keeps its own sharing.
  - 4. The clipboard content is never sent to the server before it is pasted, and a refused paste transmits nothing.
  - 5. No copy says a page can be pasted into a shared link.
  - 6. A test asserts a paste in a view only page is refused and nothing is transmitted.
  - 7. A test asserts the target page's sharing is unchanged by a paste.
- **Data:** access state.
- **API and events:** none.
- **UI:** the editor per access state.
- **Repo placement:** designer shell, sharing.
- **Dependencies:** DSG-6100, DSG-5803.
- **Acceptance:**
  - [ ] Refused without edit access.
  - [ ] Checked at paste time.
  - [ ] No access carried over.
  - [ ] Nothing transmitted on refusal.
- **Test plan:** integration (paste in each access state), unit (no transmission).
- **Sources:** our design.
- **Baseline:** `[ ]` no access rule for paste.
- **Arabic and RTL:** Not applicable.

### DSG-6104 What pasting does not do

- **Parent / sub-features:** child of DSG-6100, children DSG-6104.1 (no history), DSG-6104.2 (wording), DSG-6104.3 (limits)
- **What it does:** States that a paste is a plain insert and that the app keeps no clipboard of its own.
- **Rules and edge cases:**
  - 1. The app keeps no clipboard history and no list of what was copied, and the device's clipboard is the only one.
  - 2. A paste never triggers a fetch, an import or a template install.
  - 3. There is no paste special menu, no paste as plain text variant and no paste with formatting.
  - 4. No copy says pasting keeps the original formatting.
  - 5. The help states that pasted text arrives as plain text, in one sentence.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no clipboard history and no paste special menu exist.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-6100.
- **Acceptance:**
  - [ ] No clipboard history.
  - [ ] No fetch or import on paste.
  - [ ] No paste special.
  - [ ] Plain text, stated.
- **Test plan:** copy review, unit (no route).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
