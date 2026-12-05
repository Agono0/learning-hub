# 19.20 Bringing a deck in from another app

**Status:** reachable - `packages/core/src/anki-connect/index.ts` exists and the import graph reaches it; `packages/core/tests/anki-io.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on PLN-170..177 (import and export) and PLN-260..267 (large libraries). Grounded in `packages/core/src/anki.ts` (TSV and CSV parsing with RFC 4180 quoting, header comments `#separator`, `#html`, `#tags column`, `#deck`, `#notetype`, cloze extraction with hints, classification into `basic`/`cloze`/`reversed`, the `.apkg` path over a ZIP plus legacy SQLite, and the statement at line 782 that media and scheduling state are ignored), `packages/core/src/anki-import/template.ts` (`TEMPLATE_LIMITS` of 64K chars per side, depth 16, 2000 nodes, 100K rendered chars, and the `RefusalCode` set), `packages/core/src/anki-import/notetype.ts` (`NOTETYPE_LIMITS` of 100 fields and 100 templates, `SPECIAL_FIELDS`), `packages/core/src/anki-import/map.ts` (`MAP_LIMITS.maxOutputChars` of 64MB, all-or-nothing per model), and `packages/core/src/anki-connect/index.ts` (three sync modes, loopback on `127.0.0.1:8765`, one of which imports schedules). The last module is a live connection to a running desktop app, not a hosted service, and it is the only path that carries scheduling state.

### PLN-286 What an import reads, and what it refuses

- **Parent / sub-features:** PLN-170, area 19. Children PLN-287 (templates), PLN-291 (report).
- **What it does:** A person can bring cards in from a plain-text export or a package, and the import either takes a model whole or skips it with a named reason.
- **Rules and edge cases:**
  - 1. The plain-text path reads TSV and CSV with quoted multiline fields and escaped quotes, per RFC 4180, and a file that breaks quoting is refused rather than half-read.
  - 2. Header comments set the separator, whether the file is HTML, which column holds tags, and the deck and notetype names.
  - 3. A cloze tag with a hint is read as a cloze card with that hint, and a malformed cloze tag is reported rather than rendered as literal text.
  - 4. A card is classified as basic, cloze or reversed, and a card that fits none is reported as skipped with its line number.
  - 5. The package path reads a ZIP containing a legacy SQLite collection, and a package with a newer schema is refused with a stated reason rather than partially imported.
  - 6. A model is imported all-or-nothing: any unsupported template, field or card refuses the whole model, so a person never gets half a deck and no way to tell which half.
  - 7. Nothing in an import file is executed, and no HTML is converted or sanitized, per PLN-288.
  - 8. A test imports a file with a quoted multiline field and a cloze with a hint and asserts both cards, and a test imports a file with a broken quote and asserts a refusal with the line number.
- **Data:** none beyond the existing card and deck tables.
- **API and events:** the existing import route. Events: `import.started`, `import.finished` (exist in the import path).
- **UI:** the import screen with the file picker and the result list.
- **Repo placement:** `packages/core/src/anki.ts` (exists).
- **Dependencies:** PLN-170, PLN-267.
- **Acceptance:**
  - [ ] Quoted multiline fields read correctly.
  - [ ] A broken quote is refused with a line number.
  - [ ] A model is imported whole or skipped whole.
  - [ ] No import text is executed.
- **Test plan:** the multiline-and-hint test; the broken-quote refusal test; an all-or-nothing model test.
- **Sources:** `packages/core/src/anki.ts:1` (the supported formats), `packages/core/src/anki-import/map.ts:43`.
- **Baseline:** `[x]` the parsers exist; the refusal detail is per model, not per file.
- **Arabic and RTL:** Imported text keeps its own direction, and an Arabic card imported from a Latin-encoded file is flagged in the report rather than silently mangled.

### PLN-287 A template the importer can read, and the ones it will not guess at

- **Parent / sub-features:** PLN-286. Children PLN-288.
- **What it does:** A model with a simple template imports correctly, and a model with anything the importer cannot read is refused with a code rather than approximated.
- **Rules and edge cases:**
  - 1. The readable subset is `{{Field}}`, `{{#F}}..{{/F}}`, `{{^F}}..{{/F}}` with nesting, and `{{FrontSide}}` on the answer side only.
  - 2. A template larger than 64K characters, deeper than 16 levels, or longer than 2000 nodes is refused with its code, and the limits are constants rather than inline numbers.
  - 3. A rendered side over 100K characters is refused, so one card cannot produce a document.
  - 4. An unknown key, a filter (a `:` inside a tag), a comment, the `{{= =}}` syntax switch, or an unbalanced tag is a typed refusal, and the importer never ignores an unknown filter the way the upstream app does.
  - 5. A notetype with more than 100 fields or more than 100 templates is refused, and `Tags` and `Type` are treated as special fields rather than content.
  - 6. `{{FrontSide}}` on the question side is a refusal with its own code, because it would render the question inside itself.
  - 7. Every refusal carries a stable code and a detail string, so the report can group them without parsing prose.
  - 8. A test asserts each code is reachable from at least one crafted template, and a test asserts a nested conditional inside a negation renders correctly.
- **Data:** none.
- **API and events:** none.
- **UI:** the refusal list in the import report.
- **Repo placement:** `packages/core/src/anki-import/template.ts` (exists).
- **Dependencies:** PLN-286.
- **Acceptance:**
  - [ ] The readable subset is exactly the four constructs named.
  - [ ] Limits are constants and enforced.
  - [ ] Every refusal has a stable code.
  - [ ] An unknown filter is refused, never ignored.
- **Test plan:** a code-coverage test over crafted templates; a nested-conditional render test; a `FrontSide` on the question side test.
- **Sources:** `packages/core/src/anki-import/template.ts:13` (`TEMPLATE_LIMITS`), `:24` (`RefusalCode`), `:73` (`normalizeAnswerSource`).
- **Baseline:** `[x]` the parser and codes exist and are unit tested.
- **Arabic and RTL:** A refused model's reason is shown in the user's language, and the template text itself is never displayed as rendered output.

### PLN-288 HTML, media and filters are refused, not converted

- **Parent / sub-features:** PLN-287. Children PLN-289.
- **What it does:** A card that depends on markup, media or a filter is reported as unsupported, and the app does not try to clean it up and hope.
- **Rules and edge cases:**
  - 1. A template or field containing markup, an HTML entity, a `[sound:` tag or a `[type:` tag is refused with the `html-or-media` code.
  - 2. The refusal is per model, per PLN-286, and the report names the model and the first offending note.
  - 3. Media files are not extracted from a package in this release, and the report states that media was not imported rather than listing files it did not bring.
  - 4. A card whose text is plain but whose source carries markup is refused the same way, because the importer does not strip tags.
  - 5. The refusal names the fix the person can take: export the deck as plain text without HTML, or convert it in the other app first.
  - 6. Nothing is sanitized on import, so a card that would need sanitizing never reaches the store.
  - 7. The report counts refused models and refused notes separately, so a person can see whether one big model or many small ones failed.
  - 8. A test imports a model with a `[sound:` tag and asserts the `html-or-media` code, and a test imports the same deck as plain text and asserts it succeeds.
- **Data:** none.
- **API and events:** none.
- **UI:** the refusal list with the named fix.
- **Repo placement:** `packages/core/src/anki-import/template.ts:58` (`hasHtmlOrMedia`, exists).
- **Dependencies:** PLN-287.
- **Acceptance:**
  - [ ] Markup, entities and media tags are refused.
  - [ ] The report says media was not imported.
  - [ ] The refusal names a fix the person can take.
  - [ ] Nothing is sanitized on import.
- **Test plan:** the media-tag refusal test; the plain-text-export success test; a report-count test.
- **Sources:** `packages/core/src/anki-import/template.ts:58`, `packages/core/src/anki.ts:782`.
- **Baseline:** `[x]` the check exists; the "media not imported" statement does not.
- **Arabic and RTL:** The named fix is written in both languages and does not assume the other app's interface is in English.

### PLN-289 A note that does not match its notetype

- **Parent / sub-features:** PLN-288. Children PLN-290.
- **What it does:** When a note's field count disagrees with its notetype, or a card has no template for its ordinal, the model is refused and the reason is exact.
- **Rules and edge cases:**
  - 1. A note whose field count differs from its notetype is a `field-count` refusal, and the detail states both counts.
  - 2. A card whose ordinal has no template is a `no-template-for-ord` refusal, and the importer never synthesizes a template the other app did not generate.
  - 3. A note with no cards at all is counted as `notesWithoutCards` and reported, rather than silently dropped.
  - 4. A question side that renders empty is an `empty-question` refusal, because a card with no question is not a card.
  - 5. A notetype of an unsupported kind is an `unsupported-kind` refusal, and the kind is named in the detail.
  - 6. The all-or-nothing rule holds: one bad note refuses its model, and the other models in the same file still import.
  - 7. The report gives, per model: name, notes read, cards made, notes without cards, and the refusal code if refused.
  - 8. A test builds a model whose second note has one field too few and asserts the whole model is refused and the neighbouring model imports.
- **Data:** none.
- **API and events:** none.
- **UI:** the per-model report rows.
- **Repo placement:** `packages/core/src/anki-import/map.ts` (exists).
- **Dependencies:** PLN-288.
- **Acceptance:**
  - [ ] A field-count mismatch names both counts.
  - [ ] No template is synthesized.
  - [ ] Notes without cards are counted.
  - [ ] One bad note refuses its model only.
- **Test plan:** the one-field-too-few test; a neighbouring-model-imports test; an empty-question test.
- **Sources:** `packages/core/src/anki-import/map.ts:43` (`mapUnmatchedModel`), `:20` (`MappedNote`), `:27` (`MappedCard`).
- **Baseline:** `[x]` the mapping and refusals exist.
- **Arabic and RTL:** The report rows mirror, and counts use the user's numerals.

### PLN-290 What comes across about scheduling, and what starts fresh

- **Parent / sub-features:** PLN-289. Children PLN-292.
- **What it does:** The import states plainly whether review history and due dates come across, because a person's next month of study depends on it.
- **Rules and edge cases:**
  - 1. The file and package import paths ignore media and scheduling state, which is what the importer says at line 782, and imported cards start as new cards with no review history.
  - 2. The import screen states that before the import runs, in one sentence, not after.
  - 3. A live connection to a running desktop app can read schedules, and that mode is the only one that does, per the three modes in `anki-connect/index.ts`.
  - 4. The live mode is off by default and requires the person to start it, and it talks only to a loopback address, never to a remote host.
  - 5. A card imported with a schedule keeps its due date and interval, and its review count and lapse count are stated as carried over rather than recomputed.
  - 6. A card imported without a schedule is due immediately and is not given an invented interval, per PLN-101.
  - 7. The report states how many cards came in with a schedule and how many did not.
  - 8. A test imports a deck by file and asserts every card is new, and a test imports the same deck in live mode and asserts the due dates match the source.
- **Data:** the existing card scheduling columns; no new table.
- **API and events:** the loopback client in `packages/core/src/anki-connect/index.ts` (exists). Events: `import.schedule.carried` (`new`).
- **UI:** the one-sentence statement on the import screen and the two counts in the report.
- **Repo placement:** `packages/core/src/anki.ts:782` (exists), `packages/core/src/anki-connect/index.ts` (exists).
- **Dependencies:** PLN-289, PLN-101.
- **Acceptance:**
  - [ ] The screen states that file import carries no schedule, before it runs.
  - [ ] Only the live mode reads schedules and only over loopback.
  - [ ] A card without a schedule is due immediately.
  - [ ] The report gives both counts.
- **Test plan:** the file-import-all-new test; a live-mode due-date test against a stub server; a report-count test.
- **Sources:** `packages/core/src/anki.ts:782` ("Media and scheduling state are ignored"), `packages/core/src/anki-connect/index.ts:1` (the three modes and the loopback address).
- **Baseline:** `[~]` both paths exist; the statement on the screen does not.
- **Arabic and RTL:** The statement is one sentence in both languages and sits above the import button.

### PLN-291 A skipped model, and a person who can do something about it

- **Parent / sub-features:** PLN-286, PLN-289.
- **What it does:** The report of a skipped model tells the person which deck it was, why it was skipped, and what to try next, without a wall of codes.
- **Rules and edge cases:**
  - 1. Each skipped model is listed by its name as it appears in the source, not by an internal id.
  - 2. The reason is shown as one sentence in the user's language, with the code available behind a detail toggle rather than in the headline.
  - 3. The suggested next step is chosen by code: a template refusal suggests a plain-text export, a field-count refusal suggests checking the note in the other app.
  - 4. A skipped model does not block the rest of the file, and the report says how many models imported and how many did not.
  - 5. The report can be copied as text, so a person can send it to support without retyping.
  - 6. Nothing in the report is sent anywhere automatically.
  - 7. A skipped model's cards are not created as empty placeholders, and no deck with zero cards is created for it.
  - 8. A test imports a file with one good and one refused model and asserts one deck exists, one report row is a refusal, and the refusal sentence matches the code.
- **Data:** none.
- **API and events:** none.
- **UI:** the import report.
- **Repo placement:** `packages/core/src/anki-import/map.ts` (exists) plus the report view (`new` work in `apps/web/src/`).
- **Dependencies:** PLN-286, PLN-289.
- **Acceptance:**
  - [ ] Skipped models are named as in the source.
  - [ ] The reason is a sentence, with the code behind a toggle.
  - [ ] No empty deck is created for a skipped model.
  - [ ] The report can be copied as text.
- **Test plan:** the one-good-one-refused test; a no-empty-deck test; a copy-text test.
- **Sources:** `packages/core/src/anki-import/template.ts:24` (the code set), `packages/core/src/anki-import/map.ts:33` (`MapResult`).
- **Baseline:** `[~]` the result shape exists; the report view does not.
- **Arabic and RTL:** The report mirrors, and a model name in Latin characters sits inside the Arabic sentence without breaking its direction.

### PLN-292 An import that is too large, and the count before it starts

- **Parent / sub-features:** PLN-290, PLN-261.
- **What it does:** A large import is measured before it runs and is refused or chunked with a stated number, so a person is not left waiting on a phone.
- **Rules and edge cases:**
  - 1. The output limit is 64MB of rendered front and back text summed over one model, per `MAP_LIMITS.maxOutputChars`, and a model over it is refused with `output-too-large`.
  - 2. The import screen reads the file's size and the model count first and states them, so a person can stop before a long run.
  - 3. An import that would exceed the deck limit from PLN-261 states how many decks it would create and asks before creating them.
  - 4. The run is chunked by model, and each chunk's outcome is recorded, so an interrupted import resumes at the next model rather than from the start.
  - 5. An interrupted import leaves no partial model, per the all-or-nothing rule, and the report says where it stopped.
  - 6. The run is measured on a mid-range phone and the file states the measured figure or states that no measurement was taken; it does not guess.
  - 7. The scan limit of 50000 from PLN-260 does not apply to an import, and the two limits are named separately so neither is mistaken for the other.
  - 8. A test imports a file just under and just over the limit and asserts the refusal names the limit, and a test interrupts after the first chunk and asserts a resume from the second model.
- **Data:** an import run record (`new`): file name, models, chunk index, state.
- **API and events:** the import route with chunking. Events: `import.chunk.finished` (`new`).
- **UI:** the pre-import statement with counts.
- **Repo placement:** `packages/core/src/anki.ts` (exists) plus the run record (`new`).
- **Dependencies:** PLN-290, PLN-261.
- **Acceptance:**
  - [ ] The limit is enforced with its code.
  - [ ] Counts are shown before the run.
  - [ ] An interrupted import resumes at the next model.
  - [ ] No timing is claimed without a measurement.
- **Test plan:** the just-under and just-over tests; an interrupt-and-resume test; a deck-count prompt test.
- **Sources:** `packages/core/src/anki-import/map.ts:15` (`MAP_LIMITS`), `packages/core/src/study-session/model.ts` (the deck limit).
- **Baseline:** `[~]` the limit exists; chunking and resume do not.
- **Arabic and RTL:** The pre-import counts mirror and use the user's numerals.

### PLN-293 The import report, and what it does not claim

- **Parent / sub-features:** PLN-292, PLN-291.
- **What it does:** The report says what was imported, what was skipped and what was not attempted, and it does not describe a lossy import as a complete one.
- **Rules and edge cases:**
  - 1. The report gives cards created, models imported, models skipped, notes without cards, and media not imported.
  - 2. It states that review history was not imported when the file path was used, per PLN-290, even when every card imported.
  - 3. It states the source file name and the time, and nothing about the person's account beyond that.
  - 4. It does not say "import complete" when any model was skipped; the headline is "imported with skips" and the counts follow.
  - 5. A re-import of the same file is refused with a statement that the file was already imported at a given time, unless the person explicitly chooses to import again.
  - 6. A re-import that is chosen creates new cards and states that duplicates may exist, because no de-duplication is claimed.
  - 7. The report is kept for a stated period (`proposal`: 30 days) and then deleted, per REL-604.
  - 8. A test imports the same file twice and asserts the second is refused by default, and a test with a skipped model asserts the headline is not "complete".
- **Data:** the import run record from PLN-292, with a `finished_at` and a counts column.
- **API and events:** none.
- **UI:** the report screen.
- **Repo placement:** `packages/core/src/anki.ts` (exists) plus the report view (`new`).
- **Dependencies:** PLN-292, PLN-291.
- **Acceptance:**
  - [ ] The report gives all five counts.
  - [ ] No-review-history is stated even on a clean import.
  - [ ] The headline reflects skips.
  - [ ] A duplicate import is refused by default.
- **Test plan:** the twice-imported test; a headline-with-skip test; a retention test with a fake clock.
- **Sources:** `packages/core/src/anki.ts:782`, `packages/core/src/anki-import/map.ts:33`.
- **Baseline:** `[ ]` no report and no duplicate guard.
- **Arabic and RTL:** The report mirrors; the file name keeps its own direction inside the sentence.
