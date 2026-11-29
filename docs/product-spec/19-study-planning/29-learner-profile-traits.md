# 19.29 Learner profile traits

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/core/src/learner-profile/index.ts` (611 lines): chronotype `lark`, `intermediate`, `owl` (line 29), attention style `sustained`, `sprints`, `variable` (line 33), goal horizon `exam`, `skill`, `lifelong` (line 37), `learnerTraitsSchema` at line 43 with three 0 to 1 traits (challenge appetite, structure need, novelty seeking), `learnerArchetypeSchema` and `ARCHETYPE_LABELS` (lines 58 and 69), `appliedKnobsSchema` (line 80), `learnerProfileSchema` (line 83). The profile steers how plans are suggested. Traits are self-description, not a score and not a diagnosis, and a profile is never shown to anyone else.

### PLN-350 Answering the profile questions

- **Parent / sub-features:** PLN-318 area 19.
- **What it does:** A learner answers a few questions and can skip any of them.
- **Rules and edge cases:**
  - 1. 1. Every question can be skipped, and a skip leaves the trait at a neutral value.
  - 2. 2. The three categorical traits each have a not sure option.
  - 3. 3. The three numeric traits are 0 to 1 and are asked as a labelled slider with words at the ends.
  - 4. 4. Answers are saved as they are given, so leaving halfway loses nothing.
  - 5. 5. The questions can be redone at any time.
  - 6. 6. The profile is never required to use planning.
  - 7. 7. No question asks about health or a diagnosis.
  - 8. 8. A test skips all questions and asserts a valid neutral profile.
- **Data:** the profile row.
- **API and events:** none. Events: `profile.answered` (`new`).
- **UI:** a question flow.
- **Repo placement:** `packages/core/src/learner-profile/index.ts:83`.
- **Dependencies:** PLN-318.
- **Acceptance:**
  - [ ] All questions are skippable.
  - [ ] A neutral profile is valid.
- **Test plan:** a skip-all test; a partial-save test; a redo test.
- **Sources:** `packages/core/src/learner-profile/index.ts:43`.
- **Baseline:** `[x]` the schema exists, the flow is `[unverified]`.
- **Arabic and RTL:** Slider ends swap sides in right to left and keep their words.

### PLN-351 What a trait changes in suggestions

- **Parent / sub-features:** PLN-350.
- **What it does:** Each trait moves named suggestions and the learner can see which.
- **Rules and edge cases:**
  - 1. 1. The profile maps traits to applied knobs, `appliedKnobsSchema` at line 80 holds number or text values by name.
  - 2. 2. A suggestion that used a knob says which trait and knob.
  - 3. 3. A learner can turn off profile based suggestions entirely.
  - 4. 4. Turning off returns the plain defaults.
  - 5. 5. A knob never changes a stored plan on its own.
  - 6. 6. Knob values are bounded, with the bounds recorded where each is defined `[unverified]`.
  - 7. 7. A suggestion never says the learner is a type of person.
  - 8. 8. A test turns off the profile and asserts defaults.
- **Data:** the applied knobs record.
- **API and events:** none.
- **UI:** a why this line on a suggestion.
- **Repo placement:** `packages/core/src/learner-profile/index.ts:80`.
- **Dependencies:** PLN-350.
- **Acceptance:**
  - [ ] A suggestion names its trait.
  - [ ] Off returns defaults.
- **Test plan:** a why-line test; an off test; a no-auto-change test.
- **Sources:** `packages/core/src/learner-profile/index.ts:80`.
- **Baseline:** `[~]` the knobs shape exists, mapping `[unverified]`.
- **Arabic and RTL:** The why line is in both languages.

### PLN-352 Chronotype and planning times

- **Parent / sub-features:** PLN-350.
- **What it does:** A lark or an owl gets different suggested study times, and always can override.
- **Rules and edge cases:**
  - 1. 1. A lark is offered earlier times and an owl later ones.
  - 2. 2. Intermediate gets neither lean.
  - 3. 3. A suggestion is a range, never one minute.
  - 4. 4. The learner's real review times, once enough exist, outrank the stated chronotype, `proposal`.
  - 5. 5. A stated chronotype can be changed at any time.
  - 6. 6. Suggestions respect quiet hours from PLN-328.
  - 7. 7. A suggestion never schedules before 05:00 or after 23:00 unless the learner set it, `proposal`.
  - 8. 8. A test sets owl and asserts a later range than lark.
- **Data:** the profile chronotype.
- **API and events:** none.
- **UI:** a suggested range.
- **Repo placement:** `packages/core/src/learner-profile/index.ts:29`.
- **Dependencies:** PLN-350, PLN-328.
- **Acceptance:**
  - [ ] Owl is later than lark.
  - [ ] Real times outrank the stated type.
- **Test plan:** a lark-owl test; a quiet-hours test; a real-times test.
- **Sources:** `packages/core/src/learner-profile/index.ts:29`.
- **Baseline:** `[~]` the enum exists, the effect is `[unverified]`.
- **Arabic and RTL:** Times show in the user's numerals.

### PLN-353 Attention style and session length

- **Parent / sub-features:** PLN-350.
- **What it does:** Sprint and sustained styles get different session shapes.
- **Rules and edge cases:**
  - 1. 1. Sprints suggest shorter sessions with more breaks.
  - 2. 2. Sustained suggests longer blocks.
  - 3. 3. Variable suggests the default.
  - 4. 4. The suggestion fills the focus timer start form as a default only.
  - 5. 5. The learner can change any value before starting.
  - 6. 6. The lengths follow the limits in PLN-339.
  - 7. 7. The suggestion never exceeds the maximum length the timer accepts.
  - 8. 8. A test sets sprints and asserts shorter sessions than sustained.
- **Data:** none new.
- **API and events:** none.
- **UI:** a pre-filled start form.
- **Repo placement:** `packages/core/src/learner-profile/index.ts:33`.
- **Dependencies:** PLN-350, PLN-339.
- **Acceptance:**
  - [ ] Defaults only.
  - [ ] Limits hold.
- **Test plan:** a sprint test; a limit test; an override test.
- **Sources:** `packages/core/src/learner-profile/index.ts:33`.
- **Baseline:** `[~]` the enum exists, the effect is `[unverified]`.
- **Arabic and RTL:** Mirrors the form.

### PLN-354 Archetype labels are descriptions, not boxes

- **Parent / sub-features:** PLN-350.
- **What it does:** A label summarises the answers and the learner can hide it.
- **Rules and edge cases:**
  - 1. 1. `ARCHETYPE_LABELS` maps each archetype to a label.
  - 2. 2. A label is shown with the answers that led to it.
  - 3. 3. A label is never used to hide features.
  - 4. 4. A label can be hidden and never shown again.
  - 5. 5. A label never appears in anything shared.
  - 6. 6. Changing answers can change the label, and the change is shown.
  - 7. 7. A label never ranks one learner over another.
  - 8. 8. A test hides a label and asserts it is absent on every screen.
- **Data:** a hide flag on the profile.
- **API and events:** none.
- **UI:** a label chip with a hide action.
- **Repo placement:** `packages/core/src/learner-profile/index.ts:69`.
- **Dependencies:** PLN-350.
- **Acceptance:**
  - [ ] A label shows its reasons.
  - [ ] Hide is respected.
- **Test plan:** a reasons test; a hide test; a no-share test.
- **Sources:** `packages/core/src/learner-profile/index.ts:58` and `:69`.
- **Baseline:** `[x]` the labels exist, the hide flag is `[ ]`.
- **Arabic and RTL:** Labels are English in the code as read, Arabic labels are a gap.

### PLN-355 The profile is private and deletable

- **Parent / sub-features:** PLN-350.
- **What it does:** The profile stays on the device and the learner can delete it.
- **Rules and edge cases:**
  - 1. 1. The profile is never sent to a server or a model.
  - 2. 2. The profile is not included in an export unless chosen.
  - 3. 3. Deleting the profile resets suggestions to defaults at once.
  - 4. 4. A delete leaves plans untouched.
  - 5. 5. A backup includes the profile only if chosen, `proposal`.
  - 6. 6. The profile page shows what is stored in plain words.
  - 7. 7. No analytics event carries trait values.
  - 8. 8. A test scans events and logs for trait values after answering and asserts none.
- **Data:** none new.
- **API and events:** none.
- **UI:** a delete action and a stored-data view.
- **Repo placement:** `packages/core/src/learner-profile/index.ts`.
- **Dependencies:** PLN-350.
- **Acceptance:**
  - [ ] No trait value leaves the device.
  - [ ] Delete resets suggestions.
- **Test plan:** a log-scan test; a delete test; a plans-untouched test.
- **Sources:** `packages/core/src/learner-profile/index.ts:83`.
- **Baseline:** `[ ]` not enforced `[unverified]`.
- **Arabic and RTL:** The page is bilingual.
