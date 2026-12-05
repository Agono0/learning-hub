# 06.87 Page designer: formatting inside a text block

Repo checked at commit a3ac3012. Template: `../00-entry-template.md`. Baseline read from the text block code and `apps/web/app/globals.css`. Everything below is our design unless a Sources line says otherwise. Text blocks are DSG-1100s and pasting text is DSG-8103; this covers the formatting a user can apply.

### DSG-8700 The formatting a text block offers

- **Parent / sub-features:** child of DSG-1100, children DSG-8700.1 (options), DSG-8700.2 (apply), DSG-8700.3 (limits)
- **What it does:** Offers a short set of formatting, since a text block is a place for words and not a word processor.
- **Rules and edge cases:**
  - 1. A text block offers bold, italic, a bulleted list, a numbered list and a heading level, and nothing else.
  - 2. Formatting applies to the selected text, and with nothing selected it applies to what the user types next.
  - 3. Each formatting action is one undo step (DSG-4300).
  - 4. The app offers no font, no colour, no size, no alignment and no table.
  - 5. A test asserts the five options and no others.
  - 6. A test asserts formatting applies to a selection.
  - 7. A test asserts each action is one undo step.
- **Data:** block text.
- **API and events:** none.
- **UI:** the text block.
- **Repo placement:** text block.
- **Dependencies:** DSG-1100.
- **Acceptance:**
  - [ ] Five options.
  - [ ] Applies to selection.
  - [ ] One undo step each.
  - [ ] No fonts or colours.
- **Test plan:** unit (formatting), integration (editor).
- **Sources:** our design.
- **Baseline:** `[ ]` formatting set unstated.
- **Arabic and RTL:** Formatting controls mirror.

### DSG-8701 Headings and the page's structure

- **Parent / sub-features:** child of DSG-8700, children DSG-8701.1 (levels), DSG-8701.2 (outline), DSG-8701.3 (limits)
- **What it does:** Keeps headings meaningful for a screen reader without building an outline feature.
- **Rules and edge cases:**
  - 1. A heading in a text block has three levels, and the level is part of the text and not a block setting.
  - 2. The app never renumbers headings or builds an outline from them.
  - 3. A page's headings are exposed to a screen reader in the order they appear on the page.
  - 4. The app never stops a user from skipping a level, and it never corrects one.
  - 5. A test asserts three levels.
  - 6. A test asserts no outline is generated.
  - 7. A test asserts heading order for a screen reader.
- **Data:** block text.
- **API and events:** none.
- **UI:** the text block.
- **Repo placement:** text block.
- **Dependencies:** DSG-8700.
- **Acceptance:**
  - [ ] Three levels.
  - [ ] No outline.
  - [ ] Screen reader order.
  - [ ] No level correction.
- **Test plan:** unit (levels), accessibility check.
- **Sources:** our design.
- **Baseline:** `[ ]` heading rules unstated.
- **Arabic and RTL:** Headings mirror.

### DSG-8702 Formatting text in Arabic and Latin together

- **Parent / sub-features:** child of DSG-8700, children DSG-8702.1 (direction), DSG-8702.2 (lists), DSG-8702.3 (limits)
- **What it does:** Keeps a block holding both scripts readable, since a mixed paragraph is common.
- **Rules and edge cases:**
  - 1. A paragraph takes the direction of its first strong character, and the user can set a direction on a paragraph.
  - 2. A list marker sits on the side the paragraph reads from.
  - 3. A block never splits a mixed paragraph into two paragraphs on its own.
  - 4. The app never changes the direction of text the user set.
  - 5. A test asserts the first strong character rule.
  - 6. A test asserts the list marker side.
  - 7. A test asserts no automatic split.
- **Data:** block text.
- **API and events:** none.
- **UI:** the text block.
- **Repo placement:** text block.
- **Dependencies:** DSG-8700.
- **Acceptance:**
  - [ ] Direction from the first strong character.
  - [ ] List marker side correct.
  - [ ] No automatic split.
  - [ ] User direction kept.
- **Test plan:** unit (direction), visual check in both directions.
- **Sources:** our design.
- **Baseline:** `[ ]` direction rules unstated.
- **Arabic and RTL:** Rules as stated.

### DSG-8703 Pasting formatted text into a block

- **Parent / sub-features:** child of DSG-8700, children DSG-8703.1 (kept), DSG-8703.2 (dropped), DSG-8703.3 (limits)
- **What it does:** Keeps a paste from bringing formatting the block does not offer.
- **Rules and edge cases:**
  - 1. A paste keeps bold, italic, lists and headings, since the block offers them.
  - 2. A paste drops fonts, colours, sizes, tables and images, since the block offers none of them.
  - 3. The pasted text keeps its paragraphs and its direction.
  - 4. The app never fetches an image or a file named in pasted content (DSG-8103 rule 3).
  - 5. A test asserts the kept formatting.
  - 6. A test asserts the dropped formatting.
  - 7. A test asserts no fetch is made.
- **Data:** block text.
- **API and events:** none.
- **UI:** the text block.
- **Repo placement:** text block.
- **Dependencies:** DSG-8700.
- **Acceptance:**
  - [ ] Offered formatting kept.
  - [ ] Other formatting dropped.
  - [ ] Paragraphs kept.
  - [ ] Nothing fetched.
- **Test plan:** unit (paste), integration (editor).
- **Sources:** our design.
- **Baseline:** `[ ]` paste rules unstated.
- **Arabic and RTL:** Pasted text keeps its direction.

### DSG-8704 What formatting does not promise

- **Parent / sub-features:** child of DSG-8700, children DSG-8704.1 (no check), DSG-8704.2 (wording), DSG-8704.3 (limits)
- **What it does:** Keeps the block from checking spelling, suggesting words or promising a look.
- **Rules and edge cases:**
  - 1. The block never checks spelling or grammar and never suggests a word.
  - 2. The block never counts words for the user or states a reading time.
  - 3. No copy promises a typeface quality, a print result or a look for a page.
  - 4. The help lists the five formatting options, in one sentence.
  - 5. Wording is checked by the prohibited terms test used in this folder.
  - 6. A test asserts no spell check path exists.
  - 7. A test asserts no word count is rendered.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-8700.
- **Acceptance:**
  - [ ] No spell check.
  - [ ] No word count.
  - [ ] No look promise.
  - [ ] Options listed.
- **Test plan:** copy review, unit (no path).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
