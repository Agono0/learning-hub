# 17.54 Floating capture on desktop and tablets

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover small always available capture surfaces. Core capture is 17.1 to 17.16.

### OVR-001 Floating capture window
- **Parent / sub-features:** OVR-000 floating capture. Children OVR-002 to OVR-008.
- **What it does:** A small always on top window takes quick text and closes with Escape.
- **Rules and edge cases:**
  1. Opens by global key.
  2. Small and movable.
  3. Remembers position.
  4. Focus rules.
  5. Screen reader labels.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/floating/window.ts` (new), tests `packages/core/tests/window.test.ts` (new)
- **Dependencies:** GLB-003
- **Acceptance:**
  - [ ] Escape closes.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### OVR-002 Tablet split view capture
- **Parent / sub-features:** OVR-001.
- **What it does:** On tablets the composer can sit beside the reader.
- **Rules and edge cases:**
  1. Split view layout.
  2. Draft stays.
  3. Source link auto.
  4. Keyboard.
  5. Resize.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/floating/split.ts` (new), tests `packages/core/tests/split.test.ts` (new)
- **Dependencies:** CMP-007
- **Acceptance:**
  - [ ] Source link added.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### OVR-003 Capture while reading
- **Parent / sub-features:** OVR-001.
- **What it does:** A reader button captures text with the page anchor.
- **Rules and edge cases:**
  1. Selection or free text.
  2. Anchor stored.
  3. Return to place.
  4. Confirm toast.
  5. Offline.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/floating/reading.ts` (new), tests `packages/core/tests/reading.test.ts` (new)
- **Dependencies:** QTA-001
- **Acceptance:**
  - [ ] Anchor stored.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### OVR-004 Menu bar and tray capture
- **Parent / sub-features:** OVR-001.
- **What it does:** A tray icon opens quick capture and shows count.
- **Rules and edge cases:**
  1. Count badge.
  2. Menu items.
  3. Keyboard.
  4. Off option.
  5. Per OS notes.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/floating/tray.ts` (new), tests `packages/core/tests/tray.test.ts` (new)
- **Dependencies:** DSK-004
- **Acceptance:**
  - [ ] Count shown.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### OVR-005 Screenshot capture on desktop
- **Parent / sub-features:** OVR-001.
- **What it does:** A screenshot region capture saves an image with source info.
- **Rules and edge cases:**
  1. OS permission explained.
  2. Region select.
  3. Saved as image.
  4. Alt prompt.
  5. Cancel.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/floating/screenshot.ts` (new), tests `packages/core/tests/screenshot.test.ts` (new)
- **Dependencies:** ALT-001
- **Acceptance:**
  - [ ] Permission note shown.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### OVR-006 Capture from lock screen
- **Parent / sub-features:** OVR-001.
- **What it does:** Mobile lock screen capture limited to voice and text, no data reads.
- **Rules and edge cases:**
  1. Allowed types.
  2. Requires unlock for viewing.
  3. Setting.
  4. Queue.
  5. Privacy.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/floating/lock.ts` (new), tests `packages/core/tests/lock.test.ts` (new)
- **Dependencies:** QKA-001
- **Acceptance:**
  - [ ] No data read when locked.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### OVR-007 Floating capture privacy
- **Parent / sub-features:** OVR-001.
- **What it does:** The window never reads other apps content without user action.
- **Rules and edge cases:**
  1. No screen reading.
  2. No clipboard read unless pasted.
  3. Statement.
  4. Tests.
  5. Audit.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/floating/privacy.ts` (new), tests `packages/core/tests/privacy.test.ts` (new)
- **Dependencies:** CBH-007
- **Acceptance:**
  - [ ] No reads without action.
- **Test plan:** Test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### OVR-008 Floating capture tests
- **Parent / sub-features:** OVR-001.
- **What it does:** Tests for open, close and focus behavior.
- **Rules and edge cases:**
  1. Focus tests.
  2. Position memory.
  3. Shortcut conflicts.
  4. A11y.
  5. CI.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/floating/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** OVR-001
- **Acceptance:**
  - [ ] Cases pass.
- **Test plan:** CI.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
