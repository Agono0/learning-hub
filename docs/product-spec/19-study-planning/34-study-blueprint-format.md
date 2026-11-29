# 19.34 Study blueprint format and limits

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/core/src/blueprint/schema.ts` (166 lines, read) and `validate.ts` (241 lines, issue lines read): a blueprint is plain JSON with no code and no expressions, made of typed phases, optional tunable params and optional event triggers; it arrives from a file, a paste box or a third party, so it is untrusted input and is zod validated with strict objects; `BLUEPRINT_SCHEMA_VERSION` 1; `BLUEPRINT_LIMITS` maxPhases 40, maxParams 20, maxTriggers 20, maxBranches 6, maxRepeat 50, maxMinutes 240, maxSteps 500; phase kinds learn, practice, recall, reflect, rest; metrics score and confidence; condition operators < <= > >= ==, value 0 to 100, literal or param; ten trigger events; slug rule lowercase letters, digits and single dashes up to 48; name up to 60, summary up to 240, instructions up to 600, title up to 80; version is semver. `validateBlueprint` never throws and returns every problem at once.

### PLN-380 A blueprint is data, never code

- **Parent / sub-features:** PLN-318 area 19.
- **What it does:** A custom study method is a JSON document that cannot run code.
- **Rules and edge cases:**
  - 1. 1. A blueprint holds phases, optional params and optional triggers.
  - 2. 2. Branch conditions are structured data: a metric, an operator and a value.
  - 3. 3. No field is evaluated as code or an expression.
  - 4. 4. Instructions are plain text and are never rendered as HTML.
  - 5. 5. Objects are strict, so an unknown field is refused.
  - 6. 6. A blueprint from a file, a paste or a third party is untrusted input.
  - 7. 7. A blueprint cannot read cards, notes or accounts.
  - 8. 8. A test passes a blueprint with an extra field and with a script string in instructions and asserts a refusal and a text-only display.
- **Data:** the blueprint document.
- **API and events:** none.
- **UI:** a paste box and a preview.
- **Repo placement:** `packages/core/src/blueprint/schema.ts:1`.
- **Dependencies:** PLN-318.
- **Acceptance:**
  - [ ] No field is executable.
  - [ ] Unknown fields are refused.
- **Test plan:** an extra-field test; a script-text test; a no-access test.
- **Sources:** `packages/core/src/blueprint/schema.ts:1` to `:16` and `:130`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Instructions may be Arabic and keep their direction.

### PLN-381 Hard limits on size

- **Parent / sub-features:** PLN-380.
- **What it does:** Fixed limits stop a hostile or buggy blueprint from using up the host.
- **Rules and edge cases:**
  - 1. 1. At most 40 phases.
  - 2. 2. At most 20 params and 20 triggers.
  - 3. 3. At most 6 branches per phase.
  - 4. 4. A repeat of at most 50.
  - 5. 5. A phase of at most 240 minutes.
  - 6. 6. A session stops after 500 phase completions.
  - 7. 7. Tags number at most 8.
  - 8. 8. A test builds a blueprint one over each limit and asserts a refusal that names the limit.
- **Data:** none.
- **API and events:** none.
- **UI:** an error list.
- **Repo placement:** `packages/core/src/blueprint/schema.ts:22`.
- **Dependencies:** PLN-380.
- **Acceptance:**
  - [ ] Each limit is enforced.
  - [ ] The refusal names the limit.
- **Test plan:** a per-limit test; an at-limit pass test; a message test.
- **Sources:** `packages/core/src/blueprint/schema.ts:21` to `:31`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Numbers use the user's numerals.

### PLN-382 Field lengths and slugs

- **Parent / sub-features:** PLN-380.
- **What it does:** Names and text have set lengths and ids follow one slug rule.
- **Rules and edge cases:**
  - 1. 1. An id is a slug of lowercase letters, digits and single dashes, 1 to 48 characters.
  - 2. 2. Name up to 60, summary up to 240, title up to 80, instructions up to 600.
  - 3. 3. Text is trimmed and must not be empty.
  - 4. 4. Version is three numbers joined by dots.
  - 5. 5. The schema version must equal 1.
  - 6. 6. The author name is optional and up to 60.
  - 7. 7. Ids are Latin by rule, so an Arabic method name goes in the name field, not the id.
  - 8. 8. A test asserts a 49 character slug fails, a 600 character instruction passes and 601 fails.
- **Data:** none.
- **API and events:** none.
- **UI:** a counter by each field.
- **Repo placement:** `packages/core/src/blueprint/schema.ts:34` and `:36`.
- **Dependencies:** PLN-380.
- **Acceptance:**
  - [ ] Lengths are exact.
  - [ ] Arabic names fit in name fields.
- **Test plan:** a length test; a slug test; a version test.
- **Sources:** `packages/core/src/blueprint/schema.ts:34` to `:39` and `:130` to `:145`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Name and summary accept Arabic.

### PLN-383 Five phase kinds

- **Parent / sub-features:** PLN-380.
- **What it does:** Each phase has a kind that drives an icon and the plan summary.
- **Rules and edge cases:**
  - 1. 1. Kinds are learn, practice, recall, reflect and rest.
  - 2. 2. A kind has an icon and a text label.
  - 3. 3. A phase has a title, minutes, instructions, a scored flag, a repeat and branches.
  - 4. 4. Minutes may be 0 for an instant checkpoint.
  - 5. 5. A rest phase is never scored by default.
  - 6. 6. The plan summary adds up minutes per kind.
  - 7. 7. A rest phase counts as study time only if the learner chooses, `proposal`.
  - 8. 8. A test builds one phase of each kind and asserts the summary minutes.
- **Data:** none.
- **API and events:** none.
- **UI:** a plan summary.
- **Repo placement:** `packages/core/src/blueprint/schema.ts:42` and `:98`.
- **Dependencies:** PLN-380.
- **Acceptance:**
  - [ ] Five kinds exist.
  - [ ] The summary adds minutes per kind.
- **Test plan:** a kind test; a minutes test; a summary test.
- **Sources:** `packages/core/src/blueprint/schema.ts:41` to `:44` and `:95` to `:115`.
- **Baseline:** `[x]` the kinds exist, rest handling `[unverified]`.
- **Arabic and RTL:** Kind labels are bilingual.

### PLN-384 Numbers that come from params

- **Parent / sub-features:** PLN-380.
- **What it does:** A phase length or repeat may be a literal or a reference to a param.
- **Rules and edge cases:**
  - 1. 1. A number is a literal or an object with a param id.
  - 2. 2. A param is a number, a choice or a flag, and has a default.
  - 3. 3. A number param has a min and a max, and its default sits inside them.
  - 4. 4. A choice param default is one of its options.
  - 5. 5. A param reference that can leave the allowed range is refused unless the param sets min and max.
  - 6. 6. A reference to an unknown param or to a non-number param is refused.
  - 7. 7. The learner can change params when starting a session.
  - 8. 8. A test uses a param without a max for minutes and asserts the refusal text.
- **Data:** params.
- **API and events:** none.
- **UI:** a start form with the params.
- **Repo placement:** `packages/core/src/blueprint/validate.ts:28` and `:100`.
- **Dependencies:** PLN-380.
- **Acceptance:**
  - [ ] A range escape is refused.
  - [ ] Defaults sit inside the range.
- **Test plan:** a range test; an unknown-param test; a default test.
- **Sources:** `packages/core/src/blueprint/validate.ts:28` to `:80` and `:100` to `:140`.
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** The form mirrors.

### PLN-385 All problems at once, in plain words

- **Parent / sub-features:** PLN-380.
- **What it does:** Validation never throws and lists every problem so an author fixes it in one pass.
- **Rules and edge cases:**
  - 1. 1. Shape errors from the schema come first.
  - 2. 2. Semantic checks run after the shape passes: duplicate phase ids, unknown next or goto targets, score branches on an unscored phase, duplicate counters.
  - 3. 3. Each issue has a path and a message.
  - 4. 4. `explainIssue` turns an issue into a plain sentence.
  - 5. 5. A phase that can never be reached is a warning and not an error.
  - 6. 6. A blueprint with no path to the end is a warning that the session stops only at the step limit.
  - 7. 7. A blueprint is valid only with no errors.
  - 8. 8. A test builds a blueprint with three errors and asserts three issues with paths.
- **Data:** none.
- **API and events:** none.
- **UI:** an issue list with paths.
- **Repo placement:** `packages/core/src/blueprint/validate.ts:82` and `packages/core/src/blueprint/messages.ts:40`.
- **Dependencies:** PLN-380.
- **Acceptance:**
  - [ ] All issues are listed.
  - [ ] Warnings do not block.
- **Test plan:** a three-error test; a warning test; an explain test.
- **Sources:** `packages/core/src/blueprint/validate.ts:82` to `:183` and `messages.ts:40`.
- **Baseline:** `[x]` exists, message wording `[unverified]`.
- **Arabic and RTL:** Messages are English in code, Arabic messages are a gap.
