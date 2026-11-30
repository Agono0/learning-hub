# 06.37 Page designer: block data validation and error copy

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/components/dashboard/widgets.tsx`, `packages/core/src/design-tokens/index.ts` and `apps/web/src/lib/plugins.ts`. Everything below is our design unless a Sources line says otherwise.

### DSG-3700 Validating a block's settings

- **Parent / sub-features:** child of DSG-1200, children DSG-3700.1 (rules), DSG-3700.2 (timing), DSG-3700.3 (limits)
- **What it does:** Checks a block's settings against the block type's own rules before they are saved, so a page never holds a configuration that cannot run.
- **Rules and edge cases:**
  - 1. Each block type declares its rules: required fields, numeric ranges, string lengths and allowed source kinds.
  - 2. Validation runs on every change, on paste, on import and on restore, using the same rules everywhere.
  - 3. A failing field is marked and its message names the field, the rule and the allowed range or kind.
  - 4. Saving is blocked only for a field that would make the block unable to render; a warning level issue saves with a marker.
  - 5. Rules live with the block type in one place, so a reviewer can see the rules for a type without reading the UI.
  - 6. Validation never changes a value on its own; it reports and waits for the user.
  - 7. A test asserts every block type in the registry has declared rules.
- **Data:** per block type validation rules.
- **API and events:** none.
- **UI:** inline field messages and a block marker for warnings.
- **Repo placement:** widget registry, block settings.
- **Dependencies:** DSG-1200, DSG-500.
- **Acceptance:**
  - [ ] Rules declared per block type.
  - [ ] Same rules on change, paste, import and restore.
  - [ ] Blocking versus warning levels.
  - [ ] Never changes a value.
- **Test plan:** unit (rules per type), integration (paste an invalid block), review (registry completeness).
- **Sources:** our design.
- **Baseline:** `[ ]` no validation rules.
- **Arabic and RTL:** Messages are translated; ranges use locale digits.

### DSG-3701 Error copy a designer can act on

- **Parent / sub-features:** child of DSG-3700, children DSG-3701.1 (shape), DSG-3701.2 (tone), DSG-3701.3 (limits)
- **What it does:** Keeps validation messages short, specific and free of blame, so a designer fixes the field instead of hunting for the problem.
- **Rules and edge cases:**
  - 1. A message has the shape: what is wrong, where, and what is allowed, in one sentence under 100 characters.
  - 2. Messages never say invalid, incorrect, illegal or failed on their own; they name the rule.
  - 3. A message never addresses the person, so no you, your or please.
  - 4. A numeric message shows the current value and the allowed range.
  - 5. A source message names the kind that is allowed, such as a table source or a text field.
  - 6. Messages are checked by the same prohibited terms test used elsewhere in this folder, extended with the blame words in rule 2 and 3.
  - 7. A test asserts every message key has a translated string in each supported language.
- **Data:** message catalogue.
- **API and events:** none.
- **UI:** inline messages under fields.
- **Repo placement:** strings, block settings.
- **Dependencies:** DSG-3700.
- **Acceptance:**
  - [ ] One sentence, under 100 characters.
  - [ ] No blame or bare invalid wording.
  - [ ] Current value and range for numbers.
  - [ ] Translation coverage test.
- **Test plan:** copy review, unit (translation coverage), UI (numeric field).
- **Sources:** our design.
- **Baseline:** `[ ]` no message catalogue.
- **Arabic and RTL:** Messages are written per language, not machine translated; direction follows the reader.

### DSG-3702 A block whose source returns unexpected data

- **Parent / sub-features:** child of DSG-3700, children DSG-3702.1 (shape), DSG-3702.2 (display), DSG-3702.3 (limits)
- **What it does:** Decides what a block shows when its source returns data that does not match what the block expects, without crashing the page.
- **Rules and edge cases:**
  - 1. A shape mismatch renders the block's own fallback state, with the block title and one line naming the mismatch kind.
  - 2. A missing optional field renders the block with that field empty and no error.
  - 3. A missing required field renders the fallback state, not a partial block.
  - 4. A source returning more rows than the block's limit renders the first rows and a count of the rest (DSG-2802 rules apply to print).
  - 5. A source returning nothing renders the block's empty state, which is different from the fallback state and says so.
  - 6. The block never shows a raw value from a mismatched field, because the value may be from a different column.
  - 7. A test asserts each block type has a distinct empty state and fallback state.
- **Data:** fallback and empty state definitions per block type.
- **API and events:** none.
- **UI:** fallback and empty states.
- **Repo placement:** block renderer, widget registry.
- **Dependencies:** DSG-3700, DSG-1200.
- **Acceptance:**
  - [ ] Fallback state on shape mismatch.
  - [ ] Missing optional field is not an error.
  - [ ] Empty state distinct from fallback.
  - [ ] No raw mismatched values shown.
- **Test plan:** unit (each mismatch case), visual check of both states.
- **Sources:** our design.
- **Baseline:** `[ ]` no fallback states.
- **Arabic and RTL:** State text is translated; block titles keep their direction.

### DSG-3703 Numbers, dates and units in blocks

- **Parent / sub-features:** child of DSG-3700, children DSG-3703.1 (format), DSG-3703.2 (input), DSG-3703.3 (limits)
- **What it does:** Keeps numbers and dates consistent between what a block stores and what it shows, in the user's own formats.
- **Rules and edge cases:**
  - 1. Stored values are plain numbers and ISO dates; formatting happens at render time only.
  - 2. Displayed numbers use the user's numeral preference and locale separators (DSG-1703 rules apply).
  - 3. A numeric input accepts the locale's separators and the plain form, and stores the plain value.
  - 4. A date input uses the page language's order and shows the format beside the field once.
  - 5. A unit, where a block declares one, is stored with the value and never inferred from the column name.
  - 6. A value entered outside the block's range shows the message from DSG-3701 and is not clamped silently.
  - 7. A test asserts no stored value contains a formatted separator.
- **Data:** stored values and declared units.
- **API and events:** none.
- **UI:** numeric and date inputs with format hints.
- **Repo placement:** block settings, renderer.
- **Dependencies:** DSG-3700, DSG-1703.
- **Acceptance:**
  - [ ] Plain storage, formatted display.
  - [ ] Locale separators accepted on input.
  - [ ] Units declared, never inferred.
  - [ ] No silent clamping.
- **Test plan:** unit (round trip through locales), UI (date input in Arabic).
- **Sources:** our design.
- **Baseline:** `[ ]` no formatting rules.
- **Arabic and RTL:** Arabic digits and separators are supported both ways; date order follows the page language.

### DSG-3704 Validation when a block is imported

- **Parent / sub-features:** child of DSG-3700, children DSG-3704.1 (import), DSG-3704.2 (repair), DSG-3704.3 (limits)
- **What it does:** Handles blocks arriving from another page or workspace whose settings no longer match, without silently discarding what the user pasted.
- **Rules and edge cases:**
  - 1. An imported block is validated against the target workspace's rules before it is placed.
  - 2. A field that fails is reset to its default and the reset is listed in one summary after the paste.
  - 3. A block type that does not exist in the target workspace is placed as a named placeholder (DSG-2601 rule 5).
  - 4. A source that does not exist in the target workspace becomes an unbound block with a clear state, never a bound block pointing at nothing.
  - 5. The summary lists resets, placeholders and unbound blocks with counts, and can be dismissed once.
  - 6. Import never blocks the whole paste for one bad block; the rest are placed.
  - 7. A test asserts no imported value is kept when it fails validation.
- **Data:** import validation results.
- **API and events:** none.
- **UI:** an import summary.
- **Repo placement:** block import, block settings.
- **Dependencies:** DSG-3700, DSG-2601.
- **Acceptance:**
  - [ ] Validated before placement.
  - [ ] Resets listed in one summary.
  - [ ] Placeholders and unbound blocks named.
  - [ ] One bad block never blocks the paste.
- **Test plan:** integration (paste across workspaces), unit (no kept invalid values).
- **Sources:** our design.
- **Baseline:** `[ ]` no import validation.
- **Arabic and RTL:** The summary is translated; counts use locale digits.

### DSG-3705 Validation and page performance

- **Parent / sub-features:** child of DSG-3700, children DSG-3705.1 (cost), DSG-3705.2 (async), DSG-3705.3 (limits)
- **What it does:** Keeps validation from slowing a large page, since a rule that runs on every keystroke across two hundred blocks would make editing unusable.
- **Rules and edge cases:**
  - 1. Field level rules run immediately; cross block rules run after a short pause of 300 ms.
  - 2. Page level validation runs on save and on demand, never on every keystroke.
  - 3. A page with more than 100 blocks validates the edited block first and the rest in the background.
  - 4. Validation never blocks typing; the message appears after the field loses focus or after the pause.
  - 5. A background validation result that arrives late never overwrites a newer message for the same field.
  - 6. The page header count of problems updates when the background pass completes, not before.
  - 7. A test asserts validation work per keystroke stays under a fixed budget on a large page.
- **Data:** validation scheduling state.
- **API and events:** none.
- **UI:** messages appear after the pause, not mid word.
- **Repo placement:** block settings, page service.
- **Dependencies:** DSG-3700, DSG-1400.
- **Acceptance:**
  - [ ] Field rules immediate, cross block after 300 ms.
  - [ ] Page validation on save and on demand.
  - [ ] Late results never overwrite newer messages.
  - [ ] Keystroke budget test.
- **Test plan:** performance test (200 block page), unit (message ordering).
- **Sources:** our design.
- **Baseline:** `[ ]` no validation scheduling.
- **Arabic and RTL:** Not applicable beyond translated messages.

### DSG-3706 What validation does not promise

- **Parent / sub-features:** child of DSG-3700, children DSG-3706.1 (scope), DSG-3706.2 (wording), DSG-3706.3 (review)
- **What it does:** States that validation checks a block against its own rules and says nothing about whether the page makes sense.
- **Rules and edge cases:**
  - 1. Validation never judges content, wording, layout taste or whether a chart is meaningful.
  - 2. It never checks a block against another block's meaning, only against declared rules and cross block references.
  - 3. A page with no validation problems is not described as correct, ready or approved.
  - 4. The help text says validation checks settings and not content, in one sentence.
  - 5. No badge, score or percentage of validity is shown anywhere.
  - 6. Wording is checked by the prohibited terms test used elsewhere in this folder.
  - 7. A test asserts no validity score field exists in the page model.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in the settings help.
- **Repo placement:** block settings, strings.
- **Dependencies:** DSG-3700.
- **Acceptance:**
  - [ ] No content judgement.
  - [ ] No correct or approved wording.
  - [ ] No score or percentage.
  - [ ] No validity field in the model.
- **Test plan:** copy review, unit (model test).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated with the same limits.
