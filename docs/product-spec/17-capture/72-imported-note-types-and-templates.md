# 17.72 Imported note types and templates

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover how the importer reads note types and card templates it does not know by name, grounded in `packages/core/src/anki-import/template.ts`, `notetype.ts`, `map.ts` and the test files under `packages/core/tests/anki-import/` (read).

### NTY-001 Card template subset and refusals
- **Parent / sub-features:** NTY-000 imported note types. Children NTY-002, NTY-003.
- **What it does:** Cards from note types the importer does not know by name are built from a small, safe subset of the Anki template language. Anything else is refused by code, never guessed.
- **Rules and edge cases:**
  1. Verified supported: `{{Field}}`, `{{#Field}}...{{/Field}}` (shown when the field is not empty), `{{^Field}}...{{/Field}}` (shown when empty), nesting, and `{{FrontSide}}` on the answer side only. Tag text is trimmed; field names with spaces are kept.
  2. Verified refused with a typed code: html or media in template text (`<`, `&`, `[sound:` or `[type:`) is `html-or-media`; any `:` in a tag (a filter) is `filter` (upstream ignores unknown filters, this path refuses them); empty tag, triple brace, comment `{{!`, and syntax switch `{{=` are `syntax`; a tag with no closing braces or mismatched conditionals is `unbalanced`; a key that is not a field is `unknown-key`, checked even in branches never shown; FrontSide in a question is `frontside-on-question`.
  3. Verified limits `TEMPLATE_LIMITS`: 64 Ki characters per template, nesting depth 16, 2000 nodes, 100000 rendered characters per side; each over-limit case has its own code (`template-too-large`, `too-deep`, `too-many-nodes`, `output-too-large`); the parser is not recursive for hostile input (a test covers a very deep or wide template).
  4. Verified: a field is empty when it is only whitespace; field values are inserted as plain text and are not scanned again for template tags; Deck, Subdeck, Card and CardFlag are refused as unknown keys because they need card context; Tags and Type are accepted special fields.
  5. Verified stock divider rule: the exact token `<hr id=answer>` (case sensitive, no attributes) is the only markup allowed; the stock prefix `{{FrontSide}}` plus whitespace plus the token is dropped whole, any other single token becomes one newline, and more than one token is refused; a token inside a field value or a question template is refused.
  6. Verified: an empty answer side renders the placeholder '...' so a card is always valid; an empty question gives `empty-question` and the card is not mapped.
  7. Rule: nothing here runs template text, converts html or cleans it; a refused note type shows its code text in the import result and does not stop other note types in the same file.
- **Data:** Constants `TEMPLATE_LIMITS`; node types text, field and cond; 15 refusal codes (`RefusalCode`).
- **API and events:** Exports `parseTemplate`, `validateTemplate`, `renderTemplate`, `normalizeAnswerSource`, `hasHtmlOrMedia`, `isEmptyField`, `UnsupportedModelError` (exist).
- **UI:** Import result lists each refused note type with its code and one plain sentence.
- **Repo placement:** `packages/core/src/packages/core/src/anki-import/template.ts (exists).ts` (new), tests `packages/core/tests/template.ts (exists).test.ts` (new)
- **Dependencies:** NTY-002
- **Acceptance:**
  - [ ] A conditional on a missing field renders nothing.
  - [ ] A filter tag is refused with code filter.
  - [ ] A 17 level nest is refused with too-deep.
  - [ ] A template with 2001 nodes is refused.
  - [ ] The stock answer prefix is dropped and the back shows once.
  - [ ] A refused note type does not block another.
- **Test plan:** Existing tests (read): `template-parse.test.ts` 9 cases such as 'refuses any filter (upstream would silently ignore unknown ones)', 'refuses markup, entities and media/type tags in template text', 'caps conditional depth, node count and template size, each with a typed refusal'; `template-render.test.ts` 11 cases such as 'whitespace-only counts as empty', 'FrontSide inserts the already rendered question text verbatim', 'throws output-too-large past the cap instead of truncating'; `stock-divider.test.ts` 12 cases such as 'exact stock prefix is dropped whole, any amount of whitespace'. New: `refusal_sentences_exist_for_all_15_codes`, `result_lists_code_and_sentence`.
- **Sources:** `packages/core/src/anki-import/template.ts`, `packages/core/src/anki-import/notetype.ts` and the 7 test files under `packages/core/tests/anki-import/` (read).
- **Baseline:** `[x]` the parser, validator, renderer and 32 tests in 3 files exist (verified); the plain sentence for each of the 15 codes in the result screen is `[ ]`.
- **Arabic and RTL:** Template text and field values in Arabic render with their own direction; the code is not shown in Arabic text, only the sentence.

### NTY-002 Reading a note type from the file
- **Parent / sub-features:** NTY-001.
- **What it does:** How the importer turns the file's note type JSON into something it can render.
- **Rules and edge cases:**
  1. Verified limits `NOTETYPE_LIMITS`: at most 100 fields and 100 templates per note type.
  2. Verified: only kind 0 (normal) reaches this path; cloze (kind 1) is mapped by the existing importer and any other kind (such as image occlusion) is refused with `unsupported-kind`; a missing kind is treated as normal.
  3. Verified: each field needs a unique non empty name; each template needs text for `qfmt` and `afmt`; `ord` defaults to the template's index, must be a non negative integer and unique; any breach is `bad-notetype`.
  4. Verified: the set of known keys is the field names plus Tags and Type; `FrontSide` is handled per side and is never a conditional key; `referenced` lists every field any template uses so only those fields are checked for markup per note.
  5. Verified behavior in tests: markup or media in a referenced field skips the whole note type; markup in a field no template uses does not matter; a note whose field count differs from the note type is refused (`field-count`); a card row whose `ord` has no template is `no-template-for-ord`.
  6. Verified from the tests: a Basic copy maps front and back without repeating the front; Basic and reversed maps both existing card rows; an optional reversed card is made only when its card row exists; a name matched Basic keeps its legacy mapping.
  7. Rule: the import result counts mapped, skipped and refused per note type, with the note type name shown as text.
  8. Rule: model names are shown as plain text and never as HTML.
- **Data:** `ReadNotetype {name, fields[], known, templates: Map<ord, {ord, question, answer}>, referenced}`.
- **API and events:** `readNotetype(model, fallbackName)` (exists); `SPECIAL_FIELDS` Tags and Type.
- **UI:** Import result table: note type, cards mapped, notes skipped, reason code sentence.
- **Repo placement:** `packages/core/src/packages/core/src/anki-import/notetype.ts (exists).ts` (new), tests `packages/core/tests/notetype.ts (exists).test.ts` (new)
- **Dependencies:** NTY-001
- **Acceptance:**
  - [ ] A note type with 101 fields is refused.
  - [ ] A cloze type is not read here.
  - [ ] A duplicate field name is refused.
  - [ ] A card row with ord 3 and 2 templates is refused for that card only.
  - [ ] A reversed template with an empty question is refused, not mapped.
  - [ ] The result shows counts per note type.
- **Test plan:** Tests: existing `skip-reasons.test.ts` (14, read) with 'field value with markup or media in a referenced field skips the whole model', 'markup in a field no template references does not matter', 'field count mismatch between note and notetype', 'a cards row whose ord has no template', 'image-occlusion style or any kind other than 0 is refused as unsupported-kind', 'malformed notetypes: no fields, no templates, duplicate field, bad ord', 'a refused model does not affect an accepted model in the same file', 'too many fields or templates'; `map.test.ts` (9) and `compat.test.ts` (5). New: `result_counts_per_notetype`, `name_shown_as_text_not_html`, `empty_reversed_question_refused`.
- **Sources:** `packages/core/src/anki-import/template.ts`, `packages/core/src/anki-import/notetype.ts` and the 7 test files under `packages/core/tests/anki-import/` (read).
- **Baseline:** `[x]` the reader and its refusal tests exist (verified); the per note type counts table is `[ ]`.
- **Arabic and RTL:** Note type names in Arabic show right to left; field names stay as stored.

### NTY-003 Output budgets while mapping
- **Parent / sub-features:** NTY-001, NTY-002.
- **What it does:** Whole file limits that stop a hostile or huge file while cards are made.
- **Rules and edge cases:**
  1. Verified `MAP_LIMITS.maxOutputChars` 67108864 characters (64 Mi) of rendered front plus back summed over all cards of one note type; over it the note type is refused with 'rendered cards over the output budget'.
  2. Verified `APKG_SQLITE_BUDGETS.maxCardRows` 1000000: card rows scanned while mapping unmatched note types; over it the whole file is refused with a named error.
  3. Verified: tests cover 'cards rows scanned are budgeted (named whole-file refusal)' and 'total rendered output across the cards of one model is budgeted' and 'rendered output per side'.
  4. Rule: a whole file refusal says which budget was hit and the number, for example 'More than 1000000 card rows'.
  5. Rule: a note type refusal never changes cards already mapped for other note types in the same run, but the import is all or nothing for the deck: if the user cancels or the file is refused as a whole, no deck is created (see IRS).
  6. Rule: the estimate shown before mapping is 'About N cards' from the cards table count, not from rendering.
  7. Rule: budgets are character counts in UTF-16 units; an Arabic text counts one per character.
- **Data:** No stored data; constants as above.
- **API and events:** `MAP_LIMITS`, `APKG_SQLITE_BUDGETS` (exist); event `import.budget_hit {name}`.
- **UI:** Refusal sentence with the budget name and the number; preview line 'About 12000 cards'.
- **Repo placement:** `packages/core/src/packages/core/src/anki-import/map.ts, packages/core/src/anki.ts (exist).ts` (new), tests `packages/core/tests/anki.ts (exist).test.ts` (new)
- **Dependencies:** NTY-001, NTY-002
- **Acceptance:**
  - [ ] 1000001 card rows refuse the whole file.
  - [ ] Rendered output over 64 Mi refuses that note type.
  - [ ] The preview count matches the cards table.
  - [ ] The sentence shows the number.
- **Test plan:** Tests: existing 'cards rows scanned are budgeted (named whole-file refusal)', 'total rendered output across the cards of one model is budgeted', 'rendered output per side' (all in `skip-reasons.test.ts`). New: `sentence_has_budget_number`, `preview_count_from_table`, `arabic_counts_utf16_units`, `budget_event_has_name_only`.
- **Sources:** `packages/core/src/anki-import/map.ts`, `packages/core/src/anki.ts` and `skip-reasons.test.ts` (read).
- **Baseline:** `[x]` both budgets and 3 tests exist (verified); sentences with numbers, the preview count and the event are `[ ]`.
- **Arabic and RTL:** Numbers follow the chosen digit set.
