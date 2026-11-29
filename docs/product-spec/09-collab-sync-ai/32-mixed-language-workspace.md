# 09.32 A workspace that holds two languages

Repo facts checked at commit 37105ab against `packages/db/src/schema.ts` (text columns with no per-field language or direction), COL-057 (translation and Arabic writing support), COL-123 (snippets and result labels), COL-205 (text alternatives for people and state), HIS-060 (bounded list queries). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

Study groups mix Arabic and English in one page: an English definition, an Arabic explanation, a Latin citation. The app renders what the text says but stores no language or direction, so search, snippets and sorting treat everything as one script. These entries state how direction and language are decided per field and what that changes.

### COL-350 A field can state its language

- **Parent / sub-features:** parent COL-000 (collaboration epic), children COL-350.1 to COL-350.3
- **What it does:** Stores an optional language tag per text field, detected on write and correctable by the author, and uses it to decide direction.
- **Rules and edge cases:**
  1. A text field carries an optional language tag; when absent, direction is detected from the first strong character.
  2. Detection runs on write and never rewrites the text.
  3. The author can set the language explicitly, and an explicit value wins over detection.
  4. A tag is one of the languages the app supports for direction (Arabic, English, and any other right-to-left or left-to-right language).
  5. A field whose text is mostly digits or punctuation keeps the direction of its parent block.
  6. Changing the tag changes rendering only, and it is recorded in the version's metadata rather than the text.
  7. A test asserts detection never changes stored text and that an explicit tag wins.
- **Data:** `lang` column on text fields, nullable; migration: new migration, number assigned at implementation.
- **API and events:** written with the field; no new event.
- **UI:** a language control in the block menu, showing the detected value.
- **Repo placement:** `packages/core/src/i18n/direction.ts` (new); `packages/db/src/schema.ts`.
- **Dependencies:** COL-057, COL-205, COL-211.
- **Acceptance:**
  - [ ] Detection never rewrites text.
  - [ ] An explicit tag wins over detection.
  - [ ] A digits-only field follows its parent.
  - [ ] A tag change does not alter the text.
- **Test plan:** unit tests with Arabic, English and mixed fixtures; a digits-only test; a round-trip test.
- **Sources:** none external.
- **Baseline:** [~] Text is stored as plain strings; direction is left to the browser, with no stored language.
- **Arabic and RTL:** Detection covers Arabic script including presentation forms; the language control label is Arabic-ready.

### COL-351 Direction inside one sentence

- **Parent / sub-features:** parent COL-350, children COL-351.1 to COL-351.2
- **What it does:** Keeps a mixed sentence readable: an English term inside an Arabic sentence does not drag the punctuation to the wrong end.
- **Rules and edge cases:**
  1. A run of text in the other direction is wrapped in an isolating span at render time.
  2. A trailing period after a Latin term in an Arabic sentence stays at the visual end of the sentence.
  3. A parenthesis around a Latin term mirrors correctly without flipping the term.
  4. A list marker sits on the side of the block's direction, not the item's.
  5. A link whose label is Latin inside an Arabic paragraph keeps the label's own direction.
  6. A test asserts the punctuation position for three fixtures: term at the end, term in parentheses, term before a comma.
- **Data:** none.
- **API and events:** none.
- **UI:** render-time isolation only.
- **Repo placement:** `packages/core/src/i18n/render.ts` (new); components in `apps/web/src/components/`.
- **Dependencies:** COL-350, COL-205.
- **Acceptance:**
  - [ ] A trailing period stays at the visual end.
  - [ ] A parenthesis does not flip the term.
  - [ ] A list marker follows the block direction.
  - [ ] A Latin link label keeps its direction.
- **Test plan:** rendering tests with the three fixtures; a list test; a link test.
- **Sources:** none external.
- **Baseline:** [ ] No isolation is applied; mixed sentences are left to the browser's default behaviour.
- **Arabic and RTL:** This entry is the mixed-direction rule: isolating spans, punctuation at the visual end, list markers per block, link labels per their own script.

### COL-352 Interface language and content language

- **Parent / sub-features:** parent COL-350, children COL-352.1 to COL-352.2
- **What it does:** Separates the language of the buttons from the language of the notes, so a member can read the app in English while the workspace is Arabic.
- **Rules and edge cases:**
  1. Interface language is a per-member setting; content language is per field.
  2. The interface language never changes the direction of content, and content never changes the direction of the interface.
  3. A page whose content is mostly Arabic keeps an Arabic title in the page list even when the interface is English.
  4. A date or number in the interface follows the interface language; a date inside content follows the content's language.
  5. A member's interface language applies on every device they sign in on.
  6. A workspace can suggest a default content language for new pages, and a member may ignore the suggestion.
  7. A test asserts the interface and content directions are independent in both combinations.
- **Data:** member setting `ui_language`; workspace setting `content_language`.
- **API and events:** settings write paths; no new event.
- **UI:** language control in member settings and in workspace settings.
- **Repo placement:** `packages/core/src/i18n/settings.ts` (new); settings screens in `apps/web/app/settings/`.
- **Dependencies:** COL-350, COL-130, COL-057.
- **Acceptance:**
  - [ ] Interface and content directions are independent.
  - [ ] Dates follow their own side.
  - [ ] A member's interface language follows them across devices.
  - [ ] A content language suggestion can be ignored.
- **Test plan:** a two-by-two direction matrix test; a date-format test; a settings sync test.
- **Sources:** none external.
- **Baseline:** [ ] There is no interface language setting and no content language setting.
- **Arabic and RTL:** The interface mirrors in RTL when the interface language is Arabic; content keeps its own direction either way.

### COL-353 Search across two scripts

- **Parent / sub-features:** parent COL-350, children COL-353.1 to COL-353.2
- **What it does:** Makes search find Arabic text written with different letter forms and English text regardless of case, and says which language a result matched in.
- **Rules and edge cases:**
  1. Arabic search folds alef forms, taa marbuta and alef maqsura, and ignores diacritics.
  2. Latin search is case-insensitive and ignores accents for matching only; the stored text is unchanged.
  3. A query in one script does not match text in the other except through an explicit translation (COL-354).
  4. A result snippet is shown in the language of the matched text, with its own direction.
  5. A query mixing scripts is tokenized per script and matched as an AND across tokens.
  6. A snippet never mixes two directions without isolation (COL-351).
  7. A test asserts the Arabic folding cases and that a mixed query requires all tokens.
- **Data:** search index folds text at index time; no new table.
- **API and events:** search read; no new event.
- **UI:** results with per-result direction and a language label when the interface language differs.
- **Repo placement:** `packages/core/src/search/normalize.ts` (new); indexer in the search module.
- **Dependencies:** COL-350, COL-351, COL-120, COL-123.
- **Acceptance:**
  - [ ] Alef, taa marbuta and alef maqsura fold.
  - [ ] Diacritics are ignored for matching.
  - [ ] Stored text is unchanged.
  - [ ] A mixed query requires all tokens.
- **Test plan:** unit tests per folding case; a mixed-query test; a snippet direction test.
- **Sources:** none external.
- **Baseline:** [ ] Search has no Arabic folding and no script-aware tokenization.
- **Arabic and RTL:** This entry is the Arabic search rule: folding, diacritic-insensitive matching, per-result direction, isolated snippets.

### COL-354 Translating a shared page

- **Parent / sub-features:** parent COL-350, children COL-354.1 to COL-354.2
- **What it does:** Lets a member add a translation of a page as a linked copy, without overwriting the original.
- **Rules and edge cases:**
  1. A translation is a separate page linked to the original by a `source` link (HIS-320).
  2. The translation states the original's version or review date at the time of translation.
  3. Editing the original does not change the translation, and the translation shows that it is behind.
  4. A translation inherits the original's audience, not a wider one.
  5. An assistant-produced translation is marked as assistant-written and follows the AI rules (COL-047).
  6. A member cannot translate a page they cannot read.
  7. A test asserts the translation stays unchanged when the original is edited and that it is marked behind.
- **Data:** none beyond links and pages.
- **API and events:** translation action creates a page and a link; event `page.translated`.
- **UI:** a translate action and a behind marker on the translation.
- **Repo placement:** `packages/core/src/i18n/translate.ts` (new).
- **Dependencies:** COL-350, HIS-320, COL-047, COL-211.
- **Acceptance:**
  - [ ] A translation is a separate page with a source link.
  - [ ] Editing the original does not change it.
  - [ ] A behind marker appears.
  - [ ] The audience never widens.
- **Test plan:** unit tests over the link and the marker; an audience test; an assistant-marker test.
- **Sources:** none external.
- **Baseline:** [ ] No translation path exists.
- **Arabic and RTL:** The behind marker and the translate action are Arabic-ready; the translation page takes its own language direction.

### COL-355 Telling members which language a workspace uses

- **Parent / sub-features:** parent COL-350, children COL-355.1 to COL-355.2
- **What it does:** States the workspace's content language on the home and in invites, so a new member is not surprised by the script.
- **Rules and edge cases:**
  1. The workspace home states the content language in one line, and states "mixed" when two languages are used in more than a fifth of pages (proposal).
  2. An invite states the content language before the member accepts.
  3. The line is informational and never blocks writing in another language.
  4. A workspace with no pages shows no language line until a page exists.
  5. The line is read from the workspace setting, not detected per visit.
  6. A member whose interface language differs sees the line in their interface language, naming the content language.
  7. A test asserts the mixed threshold and that the line appears in invites.
- **Data:** reads workspace `content_language`.
- **API and events:** home and invite reads.
- **UI:** one line on the home and in the invite screen.
- **Repo placement:** `packages/core/src/i18n/settings.ts`; components in `apps/web/src/components/workspace/`.
- **Dependencies:** COL-350, COL-352, COL-150.
- **Acceptance:**
  - [ ] The home states the content language.
  - [ ] The invite states it before acceptance.
  - [ ] The line blocks nothing.
  - [ ] The mixed label uses the stated threshold.
- **Test plan:** unit tests for the threshold; an invite test; a component test.
- **Sources:** none external; the one-fifth threshold is our proposal.
- **Baseline:** [ ] No workspace states its content language anywhere.
- **Arabic and RTL:** The line is one translatable sentence naming the language in the reader's interface language.
