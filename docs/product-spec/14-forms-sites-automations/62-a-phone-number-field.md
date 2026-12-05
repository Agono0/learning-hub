# 14.62 A phone number field

Header: repo read at branch head `0f17ddb2` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the phone number answer type: capture with a country, validation without a paid lookup, and what a phone answer may never be used for. The field model is FFM-001's family; what every field type declares is FFM-002; responses are FRS-001's family; automations that could send to a number are `05-automation-engine.md`.

Read in the tree before writing:

- FFM-002 lists text, choice, number and date, file, person and relation; phone is not among them, so this file adds it as its own type with its own error codes, per FFM-002's rule that each type states what it accepts.
- Validation must stay free of paid services: no carrier lookup, no line-type check; format and length only, and the field says so.
- A collected number is personal data with one stated purpose; the automation engine (INT-001's family) may never treat collection as consent.

### PHN-001 A phone field captures the number with its country and stores a normalized form, never only the typed digits

- **Parent / sub-features:** root of 14.62, in FFM-002's field-picker family. Children PHN-002 (responses, export and search), PHN-003 (what a number may be used for).
- **What it does:** The respondent picks a country and types the national number; the field stores the country and a normalized international form, and rejects implausible input in its own words.
- **Rules and edge cases:**
  - 1. The country is an explicit choice, defaulted from the form owner's locale and changeable by the respondent, because a bare digit string is meaningless without its country and "detect from the digits" guesses wrong on shared prefixes.
  - 2. The stored value is the normalized international form plus the country code; the typed text is not kept, because keeping both invites the two to disagree forever, and the normalized form with its country reproduces a display form on demand.
  - 3. Validation is format and plausible length for the chosen country, run on entry and again at submit, with inline error text in the field's own words per FFM-002, because "invalid value" tells the respondent nothing.
  - 4. No lookup of any kind: the field never promises the number is real or reachable, and its help text says exactly that, because a silent carrier lookup would be a paid third-party call on every keystroke of personal data.
  - 5. An extension is a separate optional input, never parsed out of the digits, because "press 2 for sales" conventions differ and a parser will mangle real numbers (`proposal`).
  - 6. A test enters a valid number per several countries and asserts the normalized stored form.
  - 7. A test enters a too-short number and asserts the inline error and the submit refusal.
  - 8. A test changes country mid-entry and asserts the digits are revalidated under the new country.
- **Data:** the response value stores `phone_country` and `phone_e164`-shaped strings inside the existing response value payload; no new table.
- **API and events:** the response submit path (FRS-001's family) with the field's error codes.
- **UI:** a country picker with translated country names, a national-number input, and the extension input when the owner enables it.
- **Repo placement:** core `packages/core/src/forms/fields.ts` (`new`, with FFM-002), builder `apps/web/src/components/forms/FieldEditor.tsx` (`new`), tests (`new`).
- **Dependencies:** FFM-001, FFM-002, FRS-001.
- **Acceptance:**
  - [ ] Country is explicit with a stated default.
  - [ ] Normalized form plus country stored; typed text discarded.
  - [ ] Inline, type-specific errors.
  - [ ] No lookup call of any kind.
- **Test plan:** a per-country valid test; an invalid test; a country-switch test.
- **Sources:** our design.
- **Baseline:** `[ ]` no phone field exists in FFM-002's list.
- **Arabic and RTL:** Country names are translated, the picker mirrors, and digits render per the locale rule with the prefix staying at the line's logical start.

### PHN-002 Phone answers sort, filter, export and search as numbers with countries, not as text

- **Parent / sub-features:** PHN-001. Children PHN-002.1 (table behavior), PHN-002.2 (export shape).
- **What it does:** The response table shows the national display form, filtering matches digits regardless of the typed punctuation, and export carries the normalized form and the country as separate columns.
- **Rules and edge cases:**
  - 1. The display form is the national format of the stored country, derived at render time, because the stored international form reads badly to a respondent reviewing their own answer and the derivation is one pure function.
  - 2. Filtering and search match on digits only, so "(020) 123-4567" and "0201234567" are the same answer, because respondents type punctuation and owners search without it.
  - 3. Sorting orders by country, then digits, and the table says so, because numeric order across countries is meaningless and a silent arbitrary order reads as a bug.
  - 4. Export writes two stated columns, country and normalized number, per the export family's shape rules, because one merged column forces every downstream tool to reparse what we already knew.
  - 5. A test filters with punctuated input and asserts the digit-only match.
  - 6. A test exports and asserts the two columns.
- **Data:** no new storage; derivation at render and export.
- **API and events:** the responses and export read paths.
- **UI:** the response table cell, the filter input and the export column headers.
- **Repo placement:** core `packages/core/src/forms/fields.ts` (`new`), export shaping beside FRS-001's family, tests (`new`).
- **Dependencies:** PHN-001, FRS-001.
- **Acceptance:**
  - [ ] Display derives from the stored form.
  - [ ] Digit-only matching.
  - [ ] Two export columns.
- **Test plan:** a filter test; an export test.
- **Sources:** our design.
- **Baseline:** `[ ]` no phone answer behavior exists.
- **Arabic and RTL:** The display form keeps the international prefix at the logical start and mirrors the surrounding cell.

### PHN-003 Collecting a number never grants the right to use it, and every send path checks the stated purpose

- **Parent / sub-features:** PHN-001. Children PHN-003.1 (stated purpose), PHN-003.2 (automation checks).
- **What it does:** The owner declares on the field why the number is collected; an automation may send to it only when that declared purpose covers the send, and the respondent sees the declaration before typing.
- **Rules and edge cases:**
  - 1. The field carries a required purpose line written by the owner, shown with the field, because a phone number is the most contact-ready thing a form can ask for and silent collection is how spam starts.
  - 2. An automation step that would message a collected number refuses to activate unless the form's declared purpose covers that send, per the automation engine's activation discipline, because the purpose the respondent read is the only consent that exists.
  - 3. There is no send path in this product today; the rule binds future senders, stated plainly, because the check must exist before the integration that would need it, not after the first abuse (`proposal`).
  - 4. The response export carries the purpose line beside the number, because the person exporting personal data should carry the limit on it to wherever the file goes.
  - 5. A test tries to activate a send step against a number whose purpose does not cover it and asserts the refusal.
  - 6. A test exports and asserts the purpose column.
- **Data:** `phone purpose` text on the field definition (existing form schema), echoed in export.
- **API and events:** automation activation check (INT-001's family); event `form.automation.purpose_blocked`.
- **UI:** the purpose input in the field settings, its display on the form, and the activation refusal in the automation editor.
- **Repo placement:** core `packages/core/src/forms/fields.ts` (`new`), automation check in `05-automation-engine.md`'s module, tests (`new`).
- **Dependencies:** PHN-001, FFM-002, INT-001.
- **Acceptance:**
  - [ ] Purpose is required and shown.
  - [ ] Activation refuses an uncovered send.
  - [ ] Export carries the purpose.
- **Test plan:** a refusal test; an export test.
- **Sources:** our design.
- **Baseline:** `[ ]` no purpose mechanism exists.
- **Arabic and RTL:** The purpose line is the owner's own words and is never machine-translated; it lays out mirrored like any field help.
