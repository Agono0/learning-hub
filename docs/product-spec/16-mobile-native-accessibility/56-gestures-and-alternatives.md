# 16.56 Gestures and alternatives

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover every gesture and its non gesture alternative. Core accessibility is 16.1.

### GSM-001 Gesture inventory
- **Parent / sub-features:** GSM-000 gestures. Children GSM-002 to GSM-008.
- **What it does:** One table lists every gesture, where it works and its alternative.
- **Rules and edge cases:**
  1. Swipe, pinch, long press, drag, two finger.
  2. Alternative per gesture.
  3. Single pointer path for each.
  4. Table in the spec.
  5. Review at each release.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/gestures/inventory.ts` (new), tests `packages/core/tests/inventory.test.ts` (new)
- **Dependencies:** SWC-007
- **Acceptance:**
  - [ ] No gesture without alternative.
- **Test plan:** Review.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### GSM-002 Drag and drop alternatives
- **Parent / sub-features:** GSM-001.
- **What it does:** Every drag has a move menu or keyboard way.
- **Rules and edge cases:**
  1. Move to menu.
  2. Keyboard arrows with modifier.
  3. Announced result.
  4. Drop targets labeled.
  5. Cancel with Escape.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/gestures/drag.ts` (new), tests `packages/core/tests/drag.test.ts` (new)
- **Dependencies:** GSM-001
- **Acceptance:**
  - [ ] Alternative covers all drags.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### GSM-003 Long press and context alternatives
- **Parent / sub-features:** GSM-001.
- **What it does:** Long press actions are also in a visible menu button.
- **Rules and edge cases:**
  1. Menu button on items.
  2. Same items.
  3. Keyboard menu key.
  4. Delay respects system.
  5. Haptic cue.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/gestures/longpress.ts` (new), tests `packages/core/tests/longpress.test.ts` (new)
- **Dependencies:** TBR-003
- **Acceptance:**
  - [ ] Same items in both.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### GSM-004 Pinch and multi finger alternatives
- **Parent / sub-features:** GSM-001.
- **What it does:** Zoom and rotate have buttons and fields.
- **Rules and edge cases:**
  1. Plus and minus.
  2. Zoom field.
  3. Rotate buttons.
  4. Shortcuts.
  5. Pen and one finger flows.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/gestures/pinch.ts` (new), tests `packages/core/tests/pinch.test.ts` (new)
- **Dependencies:** ZMX-001
- **Acceptance:**
  - [ ] Buttons exist.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### GSM-005 Swipe navigation conflicts
- **Parent / sub-features:** GSM-001.
- **What it does:** Edge swipes do not conflict with system back and reading page turns.
- **Rules and edge cases:**
  1. Edge margin 20 pt (proposal).
  2. Disable swipe setting.
  3. Test on iOS and Android gesture nav.
  4. Document modes.
  5. No required edge swipe.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/gestures/edge.ts` (new), tests `packages/core/tests/edge.test.ts` (new)
- **Dependencies:** PTN-002
- **Acceptance:**
  - [ ] Setting works.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### GSM-006 Motion and tilt
- **Parent / sub-features:** GSM-001.
- **What it does:** No feature requires device motion or tilt.
- **Rules and edge cases:**
  1. Audit list.
  2. Alternatives where used.
  3. Setting off.
  4. Document.
  5. Reviewed.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/gestures/motion.ts` (new), tests `packages/core/tests/motion.test.ts` (new)
- **Dependencies:** GSM-001
- **Acceptance:**
  - [ ] Audit shows none required.
- **Test plan:** Audit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### GSM-007 Switch control and voice control
- **Parent / sub-features:** GSM-001.
- **What it does:** Controls have names that voice control can say and work with switch scanning.
- **Rules and edge cases:**
  1. Visible labels match accessible names.
  2. Grouping for scanning.
  3. No timeouts that cannot extend.
  4. Tested with iOS Voice Control and Switch Control.
  5. Android equivalents.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/gestures/switch.ts` (new), tests `packages/core/tests/switch.test.ts` (new)
- **Dependencies:** LBL-001
- **Acceptance:**
  - [ ] Names match labels.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### GSM-008 Gesture tests
- **Parent / sub-features:** GSM-001.
- **What it does:** Tests assert a non gesture path exists for each gesture row.
- **Rules and edge cases:**
  1. Table driven.
  2. Fails on missing alternative.
  3. Keyboard path.
  4. Screen reader path.
  5. CI.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/gestures/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** GSM-001
- **Acceptance:**
  - [ ] Missing alternative fails.
- **Test plan:** CI.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
