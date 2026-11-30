# 16.49 Form controls and pickers

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover date and time pickers, relative dates, ranges, numbers, selects, toggles, file inputs and control states. Core accessibility is 16.1.

### DTP-001 Accessible date and time pickers

- **Parent / sub-features:** DTP-000 pickers. Children DTP-002 to DTP-008.
- **What it does:** Date and time inputs work by typing, by calendar grid and by screen reader, in the chosen calendar and zone.
- **Rules and edge cases:**
  1. Typing is always allowed in the locale format with a format hint.
  2. The grid is a real grid with arrow key movement and Page keys for months.
  3. Invalid dates show an error naming the format.
  4. Zone is shown beside time fields.
  5. Min and max dates are stated in text.
  6. Hijri display option follows STL-007.
- **Data:** none.
- **API and events:** none.
- **UI:** a picker.
- **Repo placement:** `packages/core/src/controls/date-picker.ts` (new), tests `packages/core/tests/date-picker.test.ts` (new)
- **Dependencies:** TZN-001, STL-007
- **Acceptance:**
  - [ ] Typing works.
  - [ ] Grid keys.
  - [ ] Error names format.
  - [ ] Zone shown.
- **Test plan:** UI test with keyboard.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** the grid mirrors in RTL and weeks may start on Saturday.

### DTP-002 Relative date entry

- **Parent / sub-features:** DTP-001.
- **What it does:** Words like tomorrow or next Friday parse in both languages with a preview of the resulting date.
- **Rules and edge cases:**
  1. Preview shows the full date before saving.
  2. Ambiguous input asks.
  3. Parsing is local and rule based.
  4. Supported words are listed in help.
  5. Past dates warn in due fields.
  6. Tests list 40 phrases.
- **Data:** none.
- **API and events:** none.
- **UI:** a preview line.
- **Repo placement:** `packages/core/src/controls/relative-date.ts` (new), tests `packages/core/tests/relative-date.test.ts` (new)
- **Dependencies:** DTP-001, TZN-001
- **Acceptance:**
  - [ ] Preview.
  - [ ] Ambiguity asked.
  - [ ] 40 phrases tested.
  - [ ] Warn on past.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** Arabic phrases for day names and relative words are included.

### DTP-003 Time ranges and durations input

- **Parent / sub-features:** DTP-001.
- **What it does:** Range fields validate that end is after start and show the length in words.
- **Rules and edge cases:**
  1. Cross midnight ranges are allowed with a label.
  2. Length shown in words.
  3. Zone shown once.
  4. Error text states the problem.
  5. Keyboard friendly steppers.
  6. Seconds are not shown unless needed.
- **Data:** none.
- **API and events:** none.
- **UI:** a range field.
- **Repo placement:** `packages/core/src/controls/range.ts` (new), tests `packages/core/tests/range.test.ts` (new)
- **Dependencies:** TZN-004
- **Acceptance:**
  - [ ] End after start.
  - [ ] Length words.
  - [ ] Cross midnight.
  - [ ] Steppers.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### DTP-004 Numeric and unit inputs

- **Parent / sub-features:** DTP-001.
- **What it does:** Number fields accept locale input, show units and do not change value on scroll.
- **Rules and edge cases:**
  1. Scroll never changes a focused number.
  2. Locale separators accepted.
  3. Units are text beside the field.
  4. Min and max are stated.
  5. Arabic Indic digits accepted and normalized.
  6. Paste cleans spaces and symbols.
- **Data:** none.
- **API and events:** none.
- **UI:** a number field.
- **Repo placement:** `packages/core/src/controls/number.ts` (new), tests `packages/core/tests/number.test.ts` (new)
- **Dependencies:** TZN-005
- **Acceptance:**
  - [ ] No scroll change.
  - [ ] Locale input.
  - [ ] Digits normalized.
  - [ ] Paste cleaned.
- **Test plan:** unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** Arabic Indic digits are accepted on input.

### DTP-005 Select, combobox and multi select

- **Parent / sub-features:** DTP-001.
- **What it does:** Selection controls follow standard patterns and handle long lists with search.
- **Rules and edge cases:**
  1. Combobox has role and expanded state.
  2. Type ahead search.
  3. Multi select shows chips with remove buttons.
  4. Long lists virtualize.
  5. Escape closes and returns focus.
  6. Selected count is announced.
- **Data:** none.
- **API and events:** none.
- **UI:** a combobox.
- **Repo placement:** `packages/core/src/controls/select.ts` (new), tests `packages/core/tests/select.test.ts` (new)
- **Dependencies:** VCT-006
- **Acceptance:**
  - [ ] Roles.
  - [ ] Type ahead.
  - [ ] Chips removable.
  - [ ] Count announced.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### DTP-006 Toggles, sliders and steppers

- **Parent / sub-features:** DTP-001.
- **What it does:** Switches, sliders and steppers expose state as text and ARIA, with keyboard fine control, and the app checks their ARIA with the existing validator before a control ships.
- **Rules and edge cases:**
  1. A switch has `role=switch` and boolean `aria-checked`. The visible state word (On, Off) sits beside it; `validateAriaAttributes('switch', ...)` must return valid.
  2. A slider has numeric `aria-valuenow`, `aria-valuemin` and `aria-valuemax`, validated by the same function. A missing or string value is a build time test failure.
  3. Arrow keys move one step, Page Up and Page Down move 10 steps, Home and End go to min and max.
  4. A slider with more than 20 steps gets a numeric text field twin with the same value, linked by `aria-controls`.
  5. Touch targets are at least 44 by 44 CSS pixels (`isTargetSizeCompliant(w, h, 'learning-hub')`, verified), and never below the 24 pixel WCAG AA floor.
  6. In RTL the slider minimum is at the right and Left Arrow increases the value, matching the visual direction.
  7. Value text updates once per drag end for screen readers, not per pixel (uses the announcer from LNS-001).
- **Data:** Control definition `{id, kind: 'switch'|'slider'|'stepper', min, max, step, value, unit_label}` stored in settings keys; no new table.
- **API and events:** Client: `validateAriaAttributes(role, attrs)` and `isTargetSizeCompliant` (verified). Event `setting.changed {key}` on commit.
- **UI:** Switch with a word beside it. Slider with min and max labels and a current value label. Optional number field twin above 20 steps.
- **Repo placement:** `packages/core/src/controls/toggles.ts` (new), tests `packages/core/tests/toggles.test.ts` (new)
- **Dependencies:** SWC-004
- **Acceptance:**
  - [ ] `validateAriaAttributes('slider', {aria-valuenow: '5', aria-valuemin: 0, aria-valuemax: 10})` fails because the value is a string, and the control is fixed before merge.
  - [ ] A switch rendered with `aria-checked` undefined fails the validator.
  - [ ] Pressing Page Down on a 0 to 100 slider at 50 gives 40.
  - [ ] A 24 pixel switch fails the 44 pixel check in touch layouts.
  - [ ] In an RTL page, Left Arrow raises a slider from 3 to 4.
- **Test plan:** Unit on `validateAriaAttributes` for switch and slider (existing tests 'validates slider numeric range properties' and 'validates switch boolean aria-checked property', verified). New cases: `slider_page_down_from_50_is_40`, `slider_home_end`, `slider_rtl_left_increases`, `switch_state_word_matches_aria`, `target_43px_fails_44_law` in `apps/web/tests/controls.test.ts`.
- **Sources:** our design
- **Baseline:** `[~]` the ARIA validator for slider and switch and the target size check exist (`packages/core/src/a11y/wcag.ts`, verified). Slider key handling, the number twin and the RTL rule are `[ ]`.
- **Arabic and RTL:** sliders mirror so minimum is at the right.

### DTP-007 File pickers and drop areas

- **Parent / sub-features:** DTP-001.
- **What it does:** File inputs show allowed types and limits, accept drag and drop and report each file's result.
- **Rules and edge cases:**
  1. Types and size limits shown before choosing.
  2. Each file has its own status.
  3. Rejected files give reasons.
  4. Progress per file.
  5. Cancel per file.
  6. Keyboard path to open the picker.
- **Data:** none.
- **API and events:** none.
- **UI:** a drop area.
- **Repo placement:** `packages/core/src/controls/file-input.ts` (new), tests `packages/core/tests/file-input.test.ts` (new)
- **Dependencies:** CAP-005, KYB-006
- **Acceptance:**
  - [ ] Limits shown.
  - [ ] Per file status.
  - [ ] Reasons.
  - [ ] Keyboard path.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### DTP-008 Form control inventory and states

- **Parent / sub-features:** DTP-001.
- **What it does:** One inventory lists every control with its states: default, focus, disabled, error, loading.
- **Rules and edge cases:**
  1. States are designed for each control.
  2. Disabled controls keep a reason available.
  3. Error states use text and icon.
  4. Loading states announce once.
  5. The inventory is a table.
  6. Visual tests cover each state in three themes.
- **Data:** markdown.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/controls/inventory.ts` (new), tests `packages/core/tests/inventory.test.ts` (new)
- **Dependencies:** CLR-008
- **Acceptance:**
  - [ ] All states.
  - [ ] Reasons.
  - [ ] Text errors.
  - [ ] Three themes.
- **Test plan:** visual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
