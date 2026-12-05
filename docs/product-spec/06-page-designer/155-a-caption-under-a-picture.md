# 06.155 Page designer: a caption under a picture

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A picture block is DSG-11700 and the image's own crop is DSG-6400. Blocks are written through `packages/db/src/repos/canvas.ts`.

### DSG-15500 A caption under a picture

- **Parent / sub-features:** child of DSG-11700, children DSG-15500.1 (the caption), DSG-15500.2 (the picture), DSG-15500.3 (limits)
- **What it does:** Lets the user write one line of text under a picture that stays with the picture when it moves.
- **Rules and edge cases:**
  - 1. A caption belongs to its picture block and the app never stores it as a separate text block.
  - 2. A picture moved to another place on the page carries its caption and the app never leaves the caption behind.
  - 3. The app never shows a caption without its picture.
  - 4. The app keeps the caption's own line breaks and the app never reflows it into the picture.
  - 5. The app shows the caption under the picture at every width and the app never moves it beside the picture.
  - 6. The app never counts a caption as a block in the page's block count, on the rule in DSG-4900.
  - 7. The app never shows the caption to a reader when the picture itself is hidden, on the rule in DSG-14100.
- **Data:** blocks.caption text on the picture block, migration 040.
- **API and events:** PATCH `/api/pages/:id/blocks/:blockId` with `caption`.
- **UI:** the picture block; states: caption empty, caption set, picture hidden.
- **Repo placement:** core block shape `packages/db/src/repos/canvas.ts`, designer block settings (path unknown at 37105ab).
- **Dependencies:** DSG-11700, DSG-6400, DSG-14100.
- **Acceptance:**
  - [ ] Caption stays with the picture.
  - [ ] Caption never shows alone.
  - [ ] Line breaks kept.
  - [ ] Not counted as a block.
  - [ ] Hidden with the picture.
- **Test plan:** unit (caption on a block), manual script (move a captioned picture, hide it).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the block row at commit 37105ab with no caption field.
- **Arabic and RTL:** The caption follows the page's direction and the app never flips the picture because the caption is right to left.

### DSG-15501 A caption the user writes with no picture yet

- **Parent / sub-features:** child of DSG-15500, children DSG-15501.1 (the block), DSG-15501.2 (the words), DSG-15501.3 (limits)
- **What it does:** Keeps a caption the user typed before choosing a picture, instead of losing it.
- **Rules and edge cases:**
  - 1. A caption typed before a picture is chosen stays on the block and the app never discards it.
  - 2. The app shows the caption under the empty picture's place and the app never hides it while the block is empty.
  - 3. The app never shows the caption to a reader while the block has no picture.
  - 4. The app keeps the caption when the user picks a picture and never asks for it again.
  - 5. The app never puts the caption into the picture's file name or its description for a screen reader, on the rule in DSG-15503.
  - 6. The app never shows a line about a caption without a picture.
  - 7. The app never counts the empty block as a filled block.
- **Data:** blocks.caption on a block with no source yet.
- **API and events:** none.
- **UI:** the picture block; states: no picture, caption typed, picture chosen.
- **Repo placement:** core block shape `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-15500, DSG-11700.
- **Acceptance:**
  - [ ] Caption kept.
  - [ ] Shown only to the editor.
  - [ ] Kept when a picture is chosen.
  - [ ] Not used as the picture's description.
  - [ ] No line shown.
- **Test plan:** unit (caption before source), manual script (type a caption, then pick a picture).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a caption before a picture at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-15502 A picture that gets its caption after the page was shared

- **Parent / sub-features:** child of DSG-15500, children DSG-15502.1 (the share), DSG-15502.2 (the reader), DSG-15502.3 (limits)
- **What it does:** Keeps a shared page's copy of a caption right when the owner adds one later.
- **Rules and edge cases:**
  - 1. A caption added after a page was shared shows in the shared copy and the app never keeps the old copy without it.
  - 2. A guest reading at that moment sees the caption when the page next loads and the app never moves their place.
  - 3. The app never sends a notice to a guest about a caption.
  - 4. The app never shows the caption in a print or export taken before it was written.
  - 5. The app keeps the caption in the page's own history, on the rule in DSG-2200.
  - 6. The app never shows a caption to a guest when the picture was hidden after the share.
  - 7. The app never counts the change as a page edit for the guest's saved view.
- **Data:** none beyond blocks and page history.
- **API and events:** the page's own change record.
- **UI:** the shared page; states: caption added, guest reload.
- **Repo placement:** core block shape, page history (path unknown).
- **Dependencies:** DSG-15500, DSG-2900, DSG-2200.
- **Acceptance:**
  - [ ] Caption shows in the shared copy.
  - [ ] Guest place kept.
  - [ ] No notice sent.
  - [ ] Old export unchanged.
  - [ ] Kept in history.
- **Test plan:** unit (caption after share), manual script (share a page, add a caption, open as guest).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a caption added after a share at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-15503 A caption in a page of another language

- **Parent / sub-features:** child of DSG-15500, children DSG-15503.1 (the text), DSG-15503.2 (the description), DSG-15503.3 (limits)
- **What it does:** Keeps a caption readable in a page whose language differs, and keeps it apart from the picture's description.
- **Rules and edge cases:**
  - 1. A caption is written in the page's language and the app never translates it.
  - 2. The app keeps the caption's own direction separate from the page's and the app never flips its punctuation.
  - 3. A caption and the picture's description for a screen reader are two different texts and the app never copies one into the other.
  - 4. The app shows the caption to a screen reader after the picture's description and the app never reads it twice.
  - 5. The app never changes the caption when the page's language changes, on the rule in DSG-1700.
  - 6. The app never shows a line asking the user to translate a caption.
  - 7. The app keeps digits in a caption as the user typed them, on the rule in DSG-5600.
- **Data:** blocks.caption text.
- **API and events:** none.
- **UI:** the picture block; states: caption set, description set.
- **Repo placement:** core block shape, designer accessibility panel (path unknown).
- **Dependencies:** DSG-15500, DSG-1700, DSG-5500.
- **Acceptance:**
  - [ ] Caption not translated.
  - [ ] Direction kept.
  - [ ] Description separate.
  - [ ] Read once by a screen reader.
  - [ ] Digits unchanged.
- **Test plan:** unit (caption direction), accessibility review, manual script (read a page with a caption aloud).
- **Sources:** our design; `research/cldr-arabic-numbers-dates-bidi-04.md`.
- **Baseline:** `[ ]` no rule covers a caption in another language at commit 37105ab.
- **Arabic and RTL:** The caption's direction comes from its first strong letter and the app never inherits the page's direction over it.

### DSG-15504 What a caption never does

- **Parent / sub-features:** child of DSG-15500, children DSG-15504.1 (no block), DSG-15504.2 (no report), DSG-15504.3 (limits)
- **What it does:** Keeps a caption a caption, and stops it becoming a block, a link or a report.
- **Rules and edge cases:**
  - 1. A caption never becomes a block of its own and the app never offers to turn it into one.
  - 2. The app never carries a link's preview into a caption.
  - 3. The app never reports a caption and never counts captions.
  - 4. The app never shows a caption in the page's outline, on the rule in DSG-14500.
  - 5. The app never copies a caption into the page's description or its search text, on the rule in DSG-11900.
  - 6. The app never lets a caption be longer than a few lines and stops accepting text at its limit without a message.
  - 7. The help states in one sentence that a caption belongs to its picture.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** DSG-15500, DSG-14500.
- **Acceptance:**
  - [ ] No separate block.
  - [ ] No preview.
  - [ ] Nothing counted.
  - [ ] Not in the outline.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (type a long caption, check the outline).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a caption may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
