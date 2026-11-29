# 18.62 Reading several documents together

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover side by side reading, comparison and linked views. Core reading is 18.4.

### WDW-001 Side by side documents
- **Parent / sub-features:** WDW-000 multi document. Children WDW-002 to WDW-008.
- **What it does:** Two documents open side by side with independent scroll.
- **Rules and edge cases:**
  1. Split layout.
  2. Swap.
  3. Focus indicator.
  4. Close one.
  5. Remember pairs.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/multidoc/split.ts` (new), tests `packages/core/tests/split.test.ts` (new)
- **Dependencies:** DSK-003
- **Acceptance:**
  - [ ] Independent scroll.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### WDW-002 Linked scrolling
- **Parent / sub-features:** WDW-001.
- **What it does:** An option links scroll positions by page or by heading.
- **Rules and edge cases:**
  1. Off default.
  2. Mode choice.
  3. Offset adjust.
  4. Keyboard toggle.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/multidoc/linked.ts` (new), tests `packages/core/tests/linked.test.ts` (new)
- **Dependencies:** WDW-001
- **Acceptance:**
  - [ ] Toggle works.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### WDW-003 Compare two versions
- **Parent / sub-features:** WDW-001.
- **What it does:** Two versions of a text are compared with simple differences.
- **Rules and edge cases:**
  1. Local diff.
  2. Words level.
  3. Navigate changes.
  4. No cloud.
  5. Export list.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/multidoc/compare.ts` (new), tests `packages/core/tests/compare.test.ts` (new)
- **Dependencies:** WDW-001
- **Acceptance:**
  - [ ] Navigate changes.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### WDW-004 Copy between documents
- **Parent / sub-features:** WDW-001.
- **What it does:** Quotes copy across panes with source kept.
- **Rules and edge cases:**
  1. Drag or action.
  2. Source anchor.
  3. Undo.
  4. Keyboard.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/multidoc/copy.ts` (new), tests `packages/core/tests/copy.test.ts` (new)
- **Dependencies:** QTA-001
- **Acceptance:**
  - [ ] Source kept.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### WDW-005 Tabs for documents
- **Parent / sub-features:** WDW-001.
- **What it does:** Tabs hold open documents with a limit.
- **Rules and edge cases:**
  1. Limit 10 (proposal).
  2. Reorder.
  3. Close others.
  4. Restore on launch.
  5. Screen reader tab roles.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/multidoc/tabs.ts` (new), tests `packages/core/tests/tabs.test.ts` (new)
- **Dependencies:** WDW-001
- **Acceptance:**
  - [ ] Restore works.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### WDW-006 Window state restore
- **Parent / sub-features:** WDW-001.
- **What it does:** Window layout and positions restore after restart.
- **Rules and edge cases:**
  1. Per device.
  2. Layout stored.
  3. Missing doc handling.
  4. Reset.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/multidoc/restore.ts` (new), tests `packages/core/tests/restore.test.ts` (new)
- **Dependencies:** WDW-005
- **Acceptance:**
  - [ ] Missing doc handled.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### WDW-007 Tablet multitasking
- **Parent / sub-features:** WDW-001.
- **What it does:** Support split screen and slide over on tablets.
- **Rules and edge cases:**
  1. Resize safe.
  2. State kept.
  3. Keyboard attach.
  4. Test sizes.
  5. Unverified OS limits.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/multidoc/tablet.ts` (new), tests `packages/core/tests/tablet.test.ts` (new)
- **Dependencies:** DSP-001
- **Acceptance:**
  - [ ] Resize safe.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### WDW-008 Multi document tests
- **Parent / sub-features:** WDW-001.
- **What it does:** Tests for layout and sync of positions.
- **Rules and edge cases:**
  1. Layout cases.
  2. Linked scroll cases.
  3. Restore cases.
  4. A11y.
  5. CI.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/multidoc/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** WDW-001
- **Acceptance:**
  - [ ] Cases pass.
- **Test plan:** CI.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
