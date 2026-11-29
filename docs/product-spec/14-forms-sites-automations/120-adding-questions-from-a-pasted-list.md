# 14.120 Adding questions from a pasted list

Header: repo read at branch head `8ddd4bc2` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the builder's fast lane: paste a list of question lines, get proposed fields, adjust, add. The builder and field set are `02-form-builder-and-fields.md` (FFM-001's family); the shared question library is `29-a-shared-question-library.md`; pasting an option list into one field is `72-a-searchable-dropdown-for-long-lists.md` rule 4, a different paste.

Read in the tree before writing:

- FFM-001's field types (the paste proposes among them; it invents none)

### QIM-001 Pasting one question per line proposes fields the owner confirms before they exist

- **Parent / sub-features:** FFM-001's family.
- **What it does:** In the builder, a paste-many action takes a block of text, one question per line, and shows a preview of proposed fields - title, guessed type - which the owner adjusts and confirms to add at the cursor's position.
- **Rules and edge cases:**
  - 1. The preview is the product: nothing is created until the owner confirms, and each row's guessed type is changeable in the preview, because a paste that guesses wrong and commits is a cleanup chore dressed as a feature.
  - 2. The guess is conservative: a line ending in a question mark proposes short text; a line with obvious options (a colon followed by comma-separated words) proposes a dropdown with those options; anything unclear proposes short text, and the preview never hides that a guess happened.
  - 3. A line that is empty or only punctuation is dropped with the count shown, because a silent drop reads as lost work and a created empty field is litter.
  - 4. The paste respects the form's field limit (FFM-009.1): a paste that would cross it adds up to the limit and says how many lines were left out, never a partial silent success.
  - 5. Added fields are ordinary fields in every later act - editable, reorderable, library-eligible - because the paste is an entry lane, not a field species.
  - 6. The paste is a builder act, so it follows the builder's unsaved-work discipline (FFM-009.3): pasted-but-unconfirmed lines are part of the draft, not the form.
  - 7. A test covers the preview-confirm flow, the conservative guesses, the limit cut and the dropped-line count.
- **Data:** none new; the confirmed rows become ordinary fields.
- **API and events:** none; a builder-side transform that ends in the ordinary save.
- **UI:** the paste-many action, the preview table and the confirm.
- **Repo placement:** the builder (`apps/web`, `edit`), the line parser as a pure function with tests (`packages/core/src/`, `new`).
- **Dependencies:** FFM-001; FFM-009.
- **Acceptance:**
  - [ ] Nothing exists before confirm; guesses are marked as guesses; the limit and empty lines are reported.
- **Test plan:** the four cases.
- **Sources:** our design.
- **Baseline:** [ ] no paste-many path exists.
- **Arabic and RTL:** the preview mirrors; pasted Arabic lines keep their direction in the proposed titles.

### QIM-002 The paste never reaches outside the form being built

- **Parent / sub-features:** QIM-001.
- **What it does:** Pasted text stays in the builder: it is parsed locally, and no line is sent anywhere for guessing, because a form owner's question list is their content, not a suggestion-engine's training data.
- **Rules and edge cases:**
  - 1. All guessing is local string work; the feature works offline in the sandbox (13's family) exactly as online, stated as a test, because a paste lane that phones home contradicts RRM's stance on collecting what we do not need.
  - 2. A paste that looks like it contains someone's personal data (an email column by accident) gets no special treatment and no special harvest: it becomes field titles like any text, stated here so the rule is "we never parse for keeps," not "we parse and promise to forget."
  - 3. A test asserts no network call fires during the preview.
- **Data:** none.
- **API and events:** none.
- **UI:** none new.
- **Repo placement:** with QIM-001.
- **Dependencies:** QIM-001; RRM's stance; 13's family.
- **Acceptance:**
  - [ ] The preview makes no network call.
- **Test plan:** the network test.
- **Sources:** our design.
- **Baseline:** [ ] none.
- **Arabic and RTL:** no new surface.
