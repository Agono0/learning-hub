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
- **What it does:** Switches and sliders show state in text and support keyboard fine control.
- **Rules and edge cases:**
  1. Switch states are words.
  2. Slider shows value and range.
  3. Arrow keys step, Page keys jump.
  4. A text field twin for sliders over 20 steps.
  5. Touch targets meet SWC-004.
  6. Sliders mirror in RTL.
- **Data:** none.
- **API and events:** none.
- **UI:** controls.
- **Repo placement:** `packages/core/src/controls/toggles.ts` (new), tests `packages/core/tests/toggles.test.ts` (new)
- **Dependencies:** SWC-004
- **Acceptance:**
  - [ ] Words for states.
  - [ ] Value shown.
  - [ ] Keyboard.
  - [ ] Mirrors.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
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
