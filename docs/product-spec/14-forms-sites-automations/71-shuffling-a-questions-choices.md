# 14.71 Shuffling a question's choices

Header: repo read at branch head `4e72dc11` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the per-question shuffle toggle on choice questions: when order should not be the owner's. The ranking question (48's file) and image choice (54's file) have their own type-specific shuffle behavior; this file owns the ordinary choice field's toggle. The field model is FFM-002's family; responses are FRS-001's family.

Read in the tree before writing:

- Choice order is signal: the first option gets picked more. A shuffle toggle is the owner's tool against their own ordering bias, and it only works if the stored answer stays meaningful regardless of the order shown.

### SLL-001 The owner can shuffle a choice question's options per respondent, and the stored answer records the choice, never the position

- **Parent / sub-features:** root of 14.71. Children SLL-002 (stable order within one response), SLL-003 (questions that must never shuffle).
- **What it does:** With the toggle on, each respondent sees the options in a random order; the response stores the chosen option's id, so shuffling never corrupts the data.
- **Rules and edge cases:**
  - 1. The toggle is off by default and lives on the question, not the form, because most short questions have a natural order and only the owner knows which do not.
  - 2. The response stores the option id, never its shown position, because a stored "option 3" means a different thing per respondent under shuffle and the data would be garbage by design.
  - 3. "Other" (OTO-001's family) and any "none of the above"-style terminal option the owner marks stay pinned last, stated in the settings, because a shuffled "Other" floating to the top reads as a bug to every respondent.
  - 4. The shuffle is a real random draw per respondent, not a rotation, because a rotation is predictable from the outside and its biases are just harder to see (`proposal`).
  - 5. A test submits under shuffle twice and asserts the stored ids match the chosen options regardless of order.
  - 6. A test asserts pinned options stay last across draws.
- **Data:** the toggle on the field definition; responses store option ids (existing shape).
- **API and events:** the form render path; no new events.
- **UI:** the toggle in question settings with its pinned-option note.
- **Repo placement:** core `packages/core/src/forms/fields.ts` (`new`), the form renderer, tests (`new`).
- **Dependencies:** FFM-002, FRS-001, OTO-001.
- **Acceptance:**
  - [ ] Per-question toggle, off by default.
  - [ ] Ids stored, never positions.
  - [ ] Terminal options pinned last.
- **Test plan:** a stored-id test; a pinning test.
- **Sources:** our design.
- **Baseline:** `[ ]` no choice shuffle exists on ordinary choice fields.
- **Arabic and RTL:** Shuffling changes order only; direction and layout mirror as usual.

### SLL-002 One respondent sees one order: the shuffle is stable across pages, resume and errors on that response

- **Parent / sub-features:** SLL-001. Children SLL-002.1 (the seed), SLL-002.2 (the boundaries).
- **What it does:** The shuffled order for a response is drawn once and held for that response's lifetime, so paging back, resuming or re-rendering after an error never reshuffles under the respondent's eyes.
- **Rules and edge cases:**
  - 1. The order is drawn at first render of the question for that response and kept with the response's draft state, per save-and-resume's discipline (21's file), because options that move between pages destroy the respondent's place-finding.
  - 2. A validation error re-renders the same order, per FFM-003's submit path, because an error screen that reshuffles punishes the respondent for our rules.
  - 3. A new session by the same person on a fresh response draws fresh, because stability is per response, not per person, and reusing orders across responses would leak that we recognized them.
  - 4. The owner previewing the form sees a stated draw with a reshuffle control, because the owner checking their question deserves to see more than one draw without submitting fake responses.
  - 5. A test pages back and asserts the held order; resumes and asserts the same.
  - 6. A test asserts a fresh response draws fresh.
- **Data:** the held order rides the response draft state (21's file); no new columns.
- **API and events:** the render and resume paths.
- **UI:** the stable form and the owner's preview control.
- **Repo placement:** the form renderer (`new`), tests (`new`).
- **Dependencies:** SLL-001, FFM-003, FRS-004.
- **Acceptance:**
  - [ ] One draw per response.
  - [ ] Stable across paging, resume and errors.
  - [ ] Fresh response, fresh draw.
- **Test plan:** a stability test; a fresh-draw test.
- **Sources:** our design.
- **Baseline:** `[ ]` no stability rule exists.
- **Arabic and RTL:** No directional impact.

### SLL-003 Scales, ordered answers and ranked questions never shuffle, and the toggle says why it is unavailable

- **Parent / sub-features:** SLL-001. Children SLL-003.1 (the exclusions), SLL-003.2 (the disabled state).
- **What it does:** Question types whose order is their meaning (scales and the ranking question) do not offer the toggle; the setting explains itself where it would have been.
- **Rules and edge cases:**
  - 1. Scale-type questions (LRP-002's family) never shuffle, because a shuffled scale puts "strongly agree" left of "agree" for half the respondents and the answers stop meaning one thing.
  - 2. The ranking question (48's file) keeps its own behavior, because randomizing a ranking is its type definition, not a toggle.
  - 3. An owner-marked ordered list ("show in this order") is honored and the toggle is refused with its reason stated, because the owner who wrote "read top to bottom" instructions into the labels must not be overridden by a switch.
  - 4. Where the toggle is unavailable, the settings show it disabled with the one-line reason, per the builder's stated-limits discipline, because a missing switch makes the owner hunt; a disabled one teaches.
  - 5. A test asserts the toggle's absence or disabled state per type with the reason.
- **Data:** no new storage.
- **API and events:** the builder read path.
- **UI:** the disabled toggle with its reason line.
- **Repo placement:** the builder settings (`new`), tests (`new`).
- **Dependencies:** SLL-001, LRP-002, FFM-002.
- **Acceptance:**
  - [ ] Meaningful-order types excluded.
  - [ ] Disabled state with a stated reason.
- **Test plan:** an exclusion test.
- **Sources:** our design.
- **Baseline:** `[ ]` no exclusion rules exist.
- **Arabic and RTL:** The reason line is translated and mirrors.
