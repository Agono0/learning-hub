# 14.72 A searchable dropdown for long lists

Header: repo read at branch head `52520c40` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the choice question with two hundred options: how it stays usable. Choice fields are FFM-002's family; accessibility is FFM-007; responses are FRS-001's family.

Read in the tree before writing:

- FFM-002.2 covers choice fields without regard to list length; past a stated length a radio list is a wall, and this file owns what replaces it.

### SRG-001 Past a stated option count, a choice question renders as a searchable dropdown, and the owner can force it sooner

- **Parent / sub-features:** root of 14.72, in FFM-002's choice family. Children SRG-002 (the search itself), SRG-003 (keyboard and screen-reader behavior).
- **What it does:** A single-select question with more options than the stated threshold renders closed with a filter input; the owner can also set the rendering by hand.
- **Rules and edge cases:**
  - 1. The threshold is a stated number in the builder, with an owner override per question (auto, always list, always dropdown), because only the owner knows whether fifty countries or fifty ice creams are behind the field.
  - 2. The closed rendering shows the current value or the placeholder, opens on one action, and never hides that it is a choice question, per FFM-007's rule that the control says what it is.
  - 3. Multi-select questions keep their checkbox rendering with an optional filter input instead, because a multi-select collapsed into a dropdown hides what is already picked (`proposal`).
  - 4. The builder warns when a pasted option list crosses the threshold, with the count, because an owner who pasted a spreadsheet column deserves to know what their respondents will meet.
  - 5. A test renders above and below the threshold and asserts the two renderings.
  - 6. A test asserts the owner override wins over the threshold.
- **Data:** the rendering setting on the field definition.
- **API and events:** the form render path; no new events.
- **UI:** the closed control with its filter input, and the builder warning.
- **Repo placement:** core `packages/core/src/forms/fields.ts` (`new`), the form renderer (`new`), tests (`new`).
- **Dependencies:** FFM-002, FFM-007, FRS-001.
- **Acceptance:**
  - [ ] Stated threshold with owner override.
  - [ ] Closed rendering stays honest about being a choice.
  - [ ] Builder warns on long pastes.
- **Test plan:** a threshold test; an override test.
- **Sources:** our design.
- **Baseline:** `[ ]` no length-aware rendering exists.
- **Arabic and RTL:** The control mirrors; the filter input matches the option language's direction.

### SRG-002 The filter matches anywhere in the label, ignores case and diacritics, and says when nothing matches

- **Parent / sub-features:** SRG-001. Children SRG-002.1 (matching), SRG-002.2 (the empty state).
- **What it does:** Typing in the filter narrows the options live; matching is substring, case-insensitive and diacritic-insensitive; a no-match state says so in words.
- **Rules and edge cases:**
  - 1. Matching is substring over the whole label, not prefix-only, because nobody remembers whether it is listed as "Egypt, Arab Republic of" or under A.
  - 2. Case and diacritics fold, including Arabic presentation forms, because a respondent typing without diacritics must still find the labeled option, and the folding rules are shared with the app's other search paths.
  - 3. The filtered count is shown when the list is narrowed, because "3 of 212" is how the respondent knows their typing did something.
  - 4. No match shows a stated empty line and never a blank list, per FFM-002's own-words discipline, because a blank list reads as a broken form.
  - 5. Filtering never reorders beyond the match: matched options keep their authored order, because a relevance ranking on a known-item search is a shuffle nobody asked for.
  - 6. A test filters with folded case and diacritics and asserts the matches and the count.
  - 7. A test types a no-match string and asserts the empty line.
- **Data:** no new storage.
- **API and events:** the render path; filtering is client-side on the delivered option list.
- **UI:** the filter input, the count line and the empty state.
- **Repo placement:** the form renderer (`new`), shared folding helpers, tests (`new`).
- **Dependencies:** SRG-001, FFM-002, FFM-007.
- **Acceptance:**
  - [ ] Substring, case- and diacritic-folding.
  - [ ] Narrowed count shown.
  - [ ] Stated empty state, authored order kept.
- **Test plan:** a folding test; an empty-state test.
- **Sources:** our design.
- **Baseline:** `[ ]` no option filtering exists.
- **Arabic and RTL:** Folding covers Arabic scripts, and the count renders in the respondent's numerals.

### SRG-003 The dropdown is fully operable by keyboard and reads its state to a screen reader, per FFM-007

- **Parent / sub-features:** SRG-001. Children SRG-003.1 (the keys), SRG-003.2 (the announcements).
- **What it does:** The control opens, filters, moves and selects from the keyboard alone, and its expanded state, filtered count and selection are announced.
- **Rules and edge cases:**
  - 1. Arrow keys move, Enter selects, Escape closes and restores focus to the control, because a dropdown that strands focus is a trap for every keyboard user after this one.
  - 2. Typing goes to the filter when the control is open, and the active option follows the filtered list, because typing-to-filter that loses the highlight is a select-a-random-option machine.
  - 3. The control announces its role, its expanded state, the filtered count and the selected label, per FFM-007's landmark discipline, because a silent dropdown is a picture of a form, not a form.
  - 4. Touch targets meet the stated minimum and the control never extends past the viewport, because a two-hundred-option list on a phone is the place this control earns or loses its keep.
  - 5. A test drives the control by keyboard only and completes a selection.
  - 6. A test asserts the announced states.
- **Data:** no new storage.
- **API and events:** none.
- **UI:** the control's interaction states.
- **Repo placement:** the form renderer (`new`), tests (`new`).
- **Dependencies:** SRG-001, FFM-007.
- **Acceptance:**
  - [ ] Full keyboard operation with focus restore.
  - [ ] States announced.
  - [ ] Touch targets and viewport fit.
- **Test plan:** a keyboard test; an announcement test.
- **Sources:** our design.
- **Baseline:** `[ ]` no such control exists.
- **Arabic and RTL:** Keyboard direction follows the reading direction, and announcements are localized.
