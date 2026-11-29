# 14.48 A ranking question field

Header: repo read at branch head `7566b517` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the question type where a respondent orders a list by preference. Field types and their shared rules are `02-form-builder-and-fields.md` (FFM-002's family); validation is FFM-003; accessibility is FFM-007; what the owner sees in the inbox is FRS-002's family.

Read in the tree before writing:

- FFM-002's field-type contract applies: a ranking answer is one value with a stated shape, validated twice from one schema (FFM-003), never a row of pseudo-questions.
- FFM-007 owns the submitter's accessibility experience; a drag interaction is an offer, never the only way, and this file states the alternatives.
- The live results page (LRP-002's family) treats ranking as a stated distribution shape; this file defines what that shape is.

### RNK-001 A ranking field is one question whose answer is an ordered list of the given options

- **Parent / sub-features:** root of 14.48. Children RNK-002 (answering without dragging), RNK-003 (what the owner and the results page see).
- **What it does:** The owner adds a ranking question with a stated set of options; the respondent orders them, and the stored answer is the full ordered list, validated like any other field.
- **Rules and edge cases:**
  - 1. The answer's shape is a complete ordering of the option set: every option exactly once, no gaps, no ties, because a partial or tied answer is a different question than the one asked, and the schema (FFM-003) says so.
  - 2. The option set is bounded at a stated maximum, shown to the owner at build time, because ordering twenty items is a chore that produces noise, not preference.
  - 3. Options carry the same text and locale rules as choice fields (FFM-002's family), including Arabic and mixed-direction labels.
  - 4. The field can be required or optional by the ordinary field rules; an optional ranking left untouched stores nothing, never a default order, because a stored default would manufacture preference data.
  - 5. Editing the option set after responses exist follows the form's versioning rules (FFM-008's family): old answers keep the old option text, because an answer's meaning is fixed at the moment it was given.
  - 6. A test submits orderings and asserts the shape validation, including a duplicate and a missing option.
  - 7. A test edits options after responses and asserts old answers keep their text.
  - 8. A test leaves an optional ranking untouched and asserts nothing is stored.
- **Data:** the answer is stored in the response's field payload (FFM-001's write path) as an ordered array of option ids with the option text snapshot.
- **API and events:** the form submit path (FRS-004's family). No new events.
- **UI:** the builder's field picker gains the ranking type with its option editor and bound note.
- **Repo placement:** core `packages/core/src/forms/fields/ranking.ts` (`new`), `apps/flutter` builder and submitter widgets (`new`), tests (`new`).
- **Dependencies:** FFM-002, FFM-003, FFM-008.
- **Acceptance:**
  - [ ] One value, a complete ordering.
  - [ ] A stated, visible option bound.
  - [ ] Optional means untouched stores nothing.
  - [ ] Option edits never rewrite old answers.
- **Test plan:** a validation test; a versioning test; an optional test.
- **Sources:** our design.
- **Baseline:** `[ ]` no ranking type exists in FFM-002's list.
- **Arabic and RTL:** Options render in their own direction; the ordering affordance mirrors.

### RNK-002 Ordering is possible by keyboard, by tap, and by drag, with the same result

- **Parent / sub-features:** RNK-001. Children RNK-002.1 (the three ways), RNK-002.2 (the stated position numbers).
- **What it does:** The respondent can order options by dragging, by per-option move controls, or by keyboard, and each option shows its current position as a number throughout.
- **Rules and edge cases:**
  - 1. Dragging is one of three input paths, never the only one: each option has move-up and move-down controls, and the whole interaction is operable by keyboard with visible focus, per FFM-007's rules, because a drag-only field excludes exactly the respondents accessibility exists for.
  - 2. Every option shows its current position number at all times, updating as it moves, because "higher means more preferred" is guesswork without the number.
  - 3. The initial order is fixed for a form or shuffled per respondent as a field setting, stated to the owner, and a shuffled order is never mistaken for preference data, because initial order is a known bias and the owner chooses knowingly.
  - 4. On a small screen the same three paths exist with the same numbers, because the kiosk and embedded surfaces (34's and 10's files) carry the same question.
  - 5. A test completes the field by keyboard alone and asserts the stored ordering.
  - 6. A test asserts the position numbers track every move.
  - 7. A test sets shuffle and asserts the initial order is marked as shuffled in the stored metadata.
- **Data:** the field's `shuffle_options` setting rides the field schema (`new` key), migration number placeholder.
- **API and events:** none beyond RNK-001.
- **UI:** the submitter widget with its three input paths.
- **Repo placement:** `apps/flutter` submitter widgets (`new`), tests (`new`).
- **Dependencies:** RNK-001, FFM-007.
- **Acceptance:**
  - [ ] Three input paths, keyboard complete.
  - [ ] Position numbers always visible.
  - [ ] Shuffle is a stated setting and is marked in metadata.
- **Test plan:** a keyboard test; a numbers test; a shuffle test.
- **Sources:** our design.
- **Baseline:** `[ ]` no ordering interaction exists.
- **Arabic and RTL:** Move controls mirror; numerals use the locale's digits.

### RNK-003 The owner sees each answer's order, and aggregates show a stated average position, not a fake winner

- **Parent / sub-features:** RNK-001. Children RNK-003.1 (the inbox view), RNK-003.2 (the aggregate).
- **What it does:** The response inbox shows each ranking answer as the respondent's ordered list; aggregate views (FAN's family, LRP-002's shapes) show each option's average position and count, with the honesty notes those families require.
- **Rules and edge cases:**
  - 1. The inbox shows the answer exactly as ordered, with the option text snapshot, because the owner reads what the respondent meant at the time (RNK-001 rule 5).
  - 2. The aggregate shape is each option's average position and response count, stated as such; it never declares a single "winner," because an average of ranks is not a vote, and FAN-002's honesty rules apply.
  - 3. The export (FRS-007's family) carries the ordered list per response in the documented column shape, and the shape is named in the export's format notes, because an analyst downstream needs the shape in words.
  - 4. A shuffled field's aggregate carries the shuffle note from RNK-002, so the reader knows initial orders varied.
  - 5. On the live results page, ranking follows LRP-002's closed shape set: average position per option, with the same minimum-count rule as every other question.
  - 6. A test exports ranking answers and asserts the documented shape.
  - 7. A test asserts the aggregate shows averages and counts, never a winner label.
- **Data:** none beyond RNK-001.
- **API and events:** the inbox read path and the export path (FRS-007). No new events.
- **UI:** the inbox answer view and the aggregate block.
- **Repo placement:** core `packages/core/src/forms/fields/ranking.ts` (`new`), tests (`new`).
- **Dependencies:** RNK-001, RNK-002, FRS-007, LRP-002, FAN-002.
- **Acceptance:**
  - [ ] The inbox shows the ordered snapshot.
  - [ ] Aggregates are averages with counts, never winners.
  - [ ] The export documents the shape.
  - [ ] The shuffle note survives into aggregates.
- **Test plan:** an export test; an aggregate test.
- **Sources:** our design.
- **Baseline:** `[ ]` no ranking presentation exists.
- **Arabic and RTL:** The aggregate labels are translated.
