# 16.51 Zoom and magnification

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover app zoom, pinch, text magnifier and screen magnifier compatibility. Core accessibility is 16.1.

### ZMX-001 Pinch zoom limits and reset
- **Parent / sub-features:** ZMX-000 zoom. Children ZMX-002 to ZMX-008.
- **What it does:** Pinch zoom on documents has a clear range and a one action reset.
- **Rules and edge cases:**
  1. Range 100 to 500 percent (proposal).
  2. Double tap toggles fit width.
  3. Reset in the menu and by shortcut.
  4. Zoom level saved per document.
  5. Pinch never zooms chrome.
  6. Ink pages zoom with strokes crisp.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/zoom/pinch.ts` (new), tests `packages/core/tests/pinch.test.ts` (new)
- **Dependencies:** MAG-001
- **Acceptance:**
  - [ ] Range enforced.
  - [ ] Reset restores 100 percent.
  - [ ] Level restored on reopen.
- **Test plan:** UI test on a PDF fixture.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### ZMX-002 Zoom with text reflow
- **Parent / sub-features:** ZMX-001.
- **What it does:** At 200 percent text zoom reflowable pages reflow without horizontal scroll.
- **Rules and edge cases:**
  1. Applies to EPUB and notes.
  2. Tables get their own scroll.
  3. Images scale to width.
  4. Focus stays visible.
  5. Check at 400 percent too.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/zoom/reflow.ts` (new), tests `packages/core/tests/reflow.test.ts` (new)
- **Dependencies:** MAG-002
- **Acceptance:**
  - [ ] No horizontal scroll at 200 percent for prose.
  - [ ] Tables scroll alone.
- **Test plan:** Snapshot at 200 and 400 percent.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### ZMX-003 Screen magnifier compatibility
- **Parent / sub-features:** ZMX-001.
- **What it does:** The app works with the OS magnifier without hiding focus or popups.
- **Rules and edge cases:**
  1. Popups open near focus.
  2. No hover only content.
  3. Toasts stay long enough, 8 seconds minimum (proposal).
  4. Cursor and caret remain visible.
  5. Tested with iOS Zoom, Android Magnification, Windows Magnifier.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/zoom/os.ts` (new), tests `packages/core/tests/os.test.ts` (new)
- **Dependencies:** MAG-003
- **Acceptance:**
  - [ ] Focus visible under magnification on three systems.
  - [ ] Toasts readable.
- **Test plan:** Manual script, results in repo.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### ZMX-004 Zoom gestures and ink conflicts
- **Parent / sub-features:** ZMX-001.
- **What it does:** In ink mode two finger gestures zoom and one finger or pen draws.
- **Rules and edge cases:**
  1. Palm rejection from INK entries.
  2. Setting to swap gestures.
  3. Pen hover does not zoom.
  4. Zoom center follows fingers.
  5. Keyboard zoom with plus and minus.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/zoom/ink.ts` (new), tests `packages/core/tests/ink.test.ts` (new)
- **Dependencies:** INK-001
- **Acceptance:**
  - [ ] Pen never zooms.
  - [ ] Swap setting works.
- **Test plan:** Manual on tablet.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### ZMX-005 Large text and display zoom settings
- **Parent / sub-features:** ZMX-001.
- **What it does:** The app honors system text size and display zoom up to the largest steps.
- **Rules and edge cases:**
  1. Text scales with the system.
  2. Layout checked at largest step.
  3. No clipped labels.
  4. Minimum touch target kept.
  5. In app text size adds on top with a cap.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/zoom/system.ts` (new), tests `packages/core/tests/system.test.ts` (new)
- **Dependencies:** MAG-002
- **Acceptance:**
  - [ ] No clipping at largest step.
  - [ ] Cap documented.
- **Test plan:** Visual test at three sizes.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### ZMX-006 Zoom state in split view and windows
- **Parent / sub-features:** ZMX-001.
- **What it does:** Each pane or window keeps its own zoom.
- **Rules and edge cases:**
  1. Per pane level.
  2. Linked zoom option.
  3. Restore on resize.
  4. Persist per document.
  5. Shown in text on request.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/zoom/split.ts` (new), tests `packages/core/tests/split.test.ts` (new)
- **Dependencies:** DSK-003
- **Acceptance:**
  - [ ] Panes independent by default.
  - [ ] Linked option syncs.
- **Test plan:** Desktop UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### ZMX-007 Reduced motion for zoom animations
- **Parent / sub-features:** ZMX-001.
- **What it does:** Zoom transitions are instant when reduced motion is on.
- **Rules and edge cases:**
  1. Reads system flag.
  2. In app override.
  3. Smooth scroll off too.
  4. No bounce effects.
  5. Tested with flag both ways.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/zoom/motion.ts` (new), tests `packages/core/tests/motion.test.ts` (new)
- **Dependencies:** SYS-001
- **Acceptance:**
  - [ ] Instant with flag on.
  - [ ] Override respected.
- **Test plan:** UI test with flag.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### ZMX-008 Zoom and magnification test plan
- **Parent / sub-features:** ZMX-001.
- **What it does:** A short plan lists devices, settings and pass marks.
- **Rules and edge cases:**
  1. Six cases per document type.
  2. Pass marks written.
  3. Run each release.
  4. Defects filed with case id.
  5. Results table in docs.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/zoom/plan.ts` (new), tests `packages/core/tests/plan.test.ts` (new)
- **Dependencies:** ZMX-001
- **Acceptance:**
  - [ ] Plan has six cases per type.
  - [ ] Results recorded.
- **Test plan:** Process review.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
