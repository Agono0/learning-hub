# 14.23 A form in more than one language

Header: repo read at branch head `dd8654fe` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns one form published in several languages: how the translations are authored, how the respondent's language is chosen, and how answers stay comparable across languages. The builder is `02-form-builder-and-fields.md` (FFM-001 to FFM-008); RTL rendering is a platform concern asserted in `apps/web/next.config.ts` and the app's i18n; analytics are `09-form-analytics-and-custom-domains.md` (FAN-001).

Read in the tree before writing:

- No form, translation or response table exists in `packages/db/src/schema.ts`, so every row here is `[ ]` new with a migration placeholder.
- FFM-001 owns the field model; this file adds translations of the user-facing strings only, and it states that the field keys, types and validation are shared across languages, never translated.
- FAN-001 owns counting responses; this file states how a response's language is recorded so counts can be split without ever identifying people.

### MLT-001 One form, one field set, many translations of the strings

- **Parent / sub-features:** root of 14.23. Children MLT-002 (choosing the language), MLT-003 (answers across languages).
- **What it does:** The owner writes the form once and adds a translation of its strings per language; every language shares the same fields, types, validation and logic.
- **Rules and edge cases:**
  - 1. A translation covers the user-facing strings: question labels, help text, choices, validation messages and the submit and navigation labels; field keys, types, required flags and conditional logic are defined once and shared.
  - 2. The builder shows which strings are untranslated in each language, and a missing string falls back to the form's default language with the fallback marked in the builder, never silently blank for the respondent.
  - 3. A language's direction comes with it: an Arabic translation renders the form right-to-left with mirrored layout, and a mixed-language choice list keeps each choice in its own direction.
  - 4. Conditional logic (FFM-004) can read the language as a condition, so a question can appear only in one language, and the builder warns when a required field is hidden in some language.
  - 5. Adding a language starts from the default language's strings marked as untranslated, and removing one keeps the responses already collected (MLT-003).
  - 6. A test adds a language, translates half the strings, and asserts the untranslated list and the marked fallbacks are correct.
  - 7. A test renders the Arabic translation and asserts the layout mirrors and mixed choices keep their directions.
  - 8. A test hides a required field in one language and asserts the builder warns.
- **Data:** `form_translations(form_id, lang, strings JSON, updated_at)` (`new`), migration number placeholder.
- **API and events:** `PUT /api/forms/:id/translations/:lang` (`new`). Events `form.translation.updated`.
- **UI:** the translation view with its untranslated list.
- **Repo placement:** core `packages/core/src/forms/i18n.ts` (`new`), tests (`new`).
- **Dependencies:** FFM-001, FFM-003, FFM-004.
- **Acceptance:**
  - [ ] Strings translate; keys, types, validation and logic are shared.
  - [ ] Untranslated strings are listed and fall back marked.
  - [ ] Direction follows the language, mixed lists keep theirs.
  - [ ] Language is a usable condition with a required-field warning.
  - [ ] Removing a language keeps its responses.
- **Test plan:** a fallback test; a direction test; a condition test; a removal test.
- **Sources:** our design.
- **Baseline:** `[ ]` no translation row exists.
- **Arabic and RTL:** This entry exists largely for this: full mirroring per language, per-choice direction, and numerals in each language's style.

### MLT-002 The respondent's language is chosen by the respondent, with a stated default

- **Parent / sub-features:** MLT-001. Children MLT-002.1 (the choice), MLT-002.2 (the URL).
- **What it does:** The respondent picks the language from a stated switcher; the form opens in the default language or the browser's preference when the owner allows it, and the choice can be deep-linked.
- **Rules and edge cases:**
  - 1. The language switcher sits in the same stated place on every page of the form, in the languages' own names, so a respondent who cannot read the current language can still find their own.
  - 2. The owner chooses the default language and whether the browser's language may override it; when override is on and the browser's language has a translation, the form opens in it, and the switcher still says what is showing.
  - 3. A language can be deep-linked with a stated URL parameter, so an invitation can point at the right language directly; the parameter is documented next to the publish link (FRS-001).
  - 4. Switching languages mid-form keeps every answer, because answers are stored against field keys, not strings; the switch is instant with no data loss, and a test asserts it.
  - 5. The submitter's language is stored with the response (MLT-003), so the owner can see which languages the form is actually used in.
  - 6. A test opens the form with a browser preference and asserts the override rule and the switcher's indication.
  - 7. A test answers, switches language, and asserts every answer survives.
  - 8. A test deep-links a language and asserts the form opens in it.
- **Data:** the response's language field (`new` column on the response row).
- **API and events:** part of the publish route. No new events.
- **UI:** the switcher.
- **Repo placement:** core `packages/core/src/forms/i18n.ts` (`new`), web route (`new`), tests (`new`).
- **Dependencies:** MLT-001, FRS-001.
- **Acceptance:**
  - [ ] The switcher is fixed, in the languages' own names.
  - [ ] Default and browser-override are the owner's stated choice.
  - [ ] A documented parameter deep-links a language.
  - [ ] Switching mid-form loses nothing.
  - [ ] The response records its language.
- **Test plan:** an override test; a switch test; a deep-link test.
- **Sources:** our design.
- **Baseline:** `[ ]` no language choice exists.
- **Arabic and RTL:** The switcher labels are each language's own name; no translation of names.

### MLT-003 Answers stay one set of data, split by language only when the owner asks

- **Parent / sub-features:** MLT-001. Children MLT-003.1 (one dataset), MLT-003.2 (the split view).
- **What it does:** Responses in every language land in one inbox and one export with the field keys intact, and the language is a stated column the owner can filter by, never a reason to split the form.
- **Rules and edge cases:**
  - 1. A response is a response regardless of language: one inbox (FRS-002), one response count, one export (FRS-007), with a `lang` column naming the language the respondent used.
  - 2. Choice answers store the choice key, not the shown label, so an Arabic "yes" and an English "yes" are the same answer; exports carry the key plus the label in the form's default language, and say so in the header.
  - 3. The analytics (FAN-001) can split completion and drop-off by language as a stated view, and the split shows counts only, per the never-people rule.
  - 4. Validation messages the respondent saw are not stored with the response; the stored data is the answer, and the language column exists to help the owner read it, not to reconstruct the session.
  - 5. A test submits the same answers in two languages and asserts one dataset with two `lang` values and identical choice keys.
  - 6. A test exports and asserts the header's key-plus-default-label rule.
  - 7. A test opens the language split and asserts counts only.
- **Data:** the response's language field (MLT-002).
- **API and events:** part of the inbox and export routes. No new events.
- **UI:** the language filter and the split view.
- **Repo placement:** core `packages/core/src/forms/i18n.ts` (`new`), tests (`new`).
- **Dependencies:** MLT-001, MLT-002, FRS-002, FRS-007, FAN-001.
- **Acceptance:**
  - [ ] One inbox, one count, one export, with a language column.
  - [ ] Choices store keys; exports say what the labels are.
  - [ ] The language split is counts only.
  - [ ] No session data is stored with the answer.
- **Test plan:** a two-language submission test; an export-header test; a split-view test.
- **Sources:** our design.
- **Baseline:** `[ ]` no language column exists.
- **Arabic and RTL:** The filter and split are translated; the data keeps its own scripts.
