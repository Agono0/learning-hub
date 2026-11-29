# 18.54 Text selection in the reader

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover selecting text with touch, pen, mouse and keyboard. Core reading is 18.4.

### SLC-001 Selection by touch handles
- **Parent / sub-features:** SLC-000 selection. Children SLC-002 to SLC-008.
- **What it does:** Long press selects a word and handles extend it with a magnifier.
- **Rules and edge cases:**
  1. Handles large enough.
  2. Magnifier loupe.
  3. Word and sentence expand.
  4. Does not fight page turn.
  5. Haptic tick.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/selection/touch.ts` (new), tests `packages/core/tests/touch.test.ts` (new)
- **Dependencies:** PTN-002
- **Acceptance:**
  - [ ] Handles extend.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SLC-002 Selection by keyboard
- **Parent / sub-features:** SLC-001.
- **What it does:** Shift with arrows extends selection and a shortcut opens actions.
- **Rules and edge cases:**
  1. Shift arrows.
  2. Ctrl shift arrows by word.
  3. Select paragraph shortcut.
  4. Actions key.
  5. Screen reader reads selection.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/selection/keyboard.ts` (new), tests `packages/core/tests/keyboard.test.ts` (new)
- **Dependencies:** KYB-001
- **Acceptance:**
  - [ ] Selection announced.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SLC-003 Selection across pages and columns
- **Parent / sub-features:** SLC-001.
- **What it does:** Selections can cross pages and respect column order.
- **Rules and edge cases:**
  1. Reading order logic.
  2. PDF text order fallback.
  3. Warn when order uncertain.
  4. Copy order same.
  5. Fixtures.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/selection/across.ts` (new), tests `packages/core/tests/across.test.ts` (new)
- **Dependencies:** SLC-001
- **Acceptance:**
  - [ ] Two columns correct.
- **Test plan:** Fixture.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SLC-004 Selection in scanned text
- **Parent / sub-features:** SLC-001.
- **What it does:** Selecting OCR text works with region fallback.
- **Rules and edge cases:**
  1. OCR layer text.
  2. Region select if none.
  3. Confidence label.
  4. Copy as text.
  5. Arabic OCR note unverified.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/selection/ocr.ts` (new), tests `packages/core/tests/ocr.test.ts` (new)
- **Dependencies:** OCR-001
- **Acceptance:**
  - [ ] Region fallback works.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SLC-005 Selection with pen
- **Parent / sub-features:** SLC-001.
- **What it does:** Pen can select by tap and drag or by lasso in ink mode.
- **Rules and edge cases:**
  1. Mode clear.
  2. Lasso for ink.
  3. Text select for typed.
  4. Switch by tool.
  5. No accidental selects.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/selection/pen.ts` (new), tests `packages/core/tests/pen.test.ts` (new)
- **Dependencies:** INK-001
- **Acceptance:**
  - [ ] Mode switches.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SLC-006 Selection actions
- **Parent / sub-features:** SLC-001.
- **What it does:** Actions: copy, highlight, note, quote, look up, read aloud.
- **Rules and edge cases:**
  1. Order stable.
  2. Custom list.
  3. Disabled when invalid.
  4. Shortcuts.
  5. Screen reader.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/selection/actions.ts` (new), tests `packages/core/tests/actions.test.ts` (new)
- **Dependencies:** PEN-001
- **Acceptance:**
  - [ ] Order stable.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SLC-007 Selection limits
- **Parent / sub-features:** SLC-001.
- **What it does:** Very large selections are capped for actions with a message.
- **Rules and edge cases:**
  1. Cap 20,000 characters (proposal).
  2. Message.
  3. Copy allowed up to limit.
  4. Quote cap.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/selection/limits.ts` (new), tests `packages/core/tests/limits.test.ts` (new)
- **Dependencies:** SLC-001
- **Acceptance:**
  - [ ] Cap message shown.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### SLC-008 Selection tests
- **Parent / sub-features:** SLC-001.
- **What it does:** Tests for touch, keyboard and across page cases.
- **Rules and edge cases:**
  1. Touch simulation.
  2. Keyboard.
  3. Cross page.
  4. RTL.
  5. CI.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/selection/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** SLC-001
- **Acceptance:**
  - [ ] RTL selection correct.
- **Test plan:** CI.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
