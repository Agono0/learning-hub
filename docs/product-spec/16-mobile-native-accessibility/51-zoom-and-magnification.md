# 16.51 Zoom and magnification

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover app zoom, pinch, text magnifier and screen magnifier compatibility. Core accessibility is 16.1.

### ZMX-001 Pinch zoom limits and reset
- **Parent / sub-features:** ZMX-000 zoom. Children ZMX-002 to ZMX-008.
- **What it does:** Pinch zoom on pages and documents. The app does not block it today; document specific zoom levels are new.
- **Rules and edge cases:**
  1. Verified in `layout.tsx`: the exported viewport is `width: device-width`, `initialScale: 1`, `viewportFit: cover` and a theme color; there is no `maximumScale` and no `userScalable: false`, so browser pinch zoom is allowed (this must stay: blocking it fails WCAG 1.4.4).
  2. Verified in `globals.css`: `text-size-adjust: 100%` on html (no text inflation on Android) and, on coarse pointers, `.input` and `select.input` use 16 px text with 44 px minimum height, which also stops iOS from zooming the page on focus.
  3. Verified in `InkPad.tsx`: the drawing canvas has `touch-action: none` and pointer capture, so a two finger pinch over the canvas is not handled by the browser; the page can still be zoomed outside the canvas. Ink zoom needs its own gesture code.
  4. Rule: the in app document zoom range is 50 to 400 percent in steps of 25 (proposal; replaces the earlier 100 to 500 guess), default 100; the reset sets 100 and fits width.
  5. Rule: Reset is in the document menu, on the keyboard (Ctrl or Cmd plus 0) and by double tap on the page; the double tap toggles between fit width and 100 percent.
  6. Rule: the level is saved per document in local storage with the document id, at most 200 documents kept, oldest dropped.
  7. Rule: pinch changes only the document area; the toolbar, bottom bar and menus never scale with the pinch.
  8. Rule: the current level shows as text ('150 percent') in the status line on every change, for screen reader users and for people who cannot see the gesture.
  9. Rule: zoom state applies in layout pixels so text stays crisp (re-render, not bitmap scaling); ink strokes are drawn from vector points at the new scale.
- **Data:** Local `docZoom: {[docId]: {level, fit}}`, at most 200 entries; no server data.
- **API and events:** Pure `clampZoom(level): 50..400` and `nextZoomStep(level, dir)` (new); events `zoom.changed {level}` with no document id.
- **UI:** Document menu: Zoom in, Zoom out, Fit width, Reset 100 percent; status line with the level; the keyboard shortcuts.
- **Repo placement:** `packages/core/src/zoom/pinch.ts` (new), tests `packages/core/tests/pinch.test.ts` (new)
- **Dependencies:** MAG-001
- **Acceptance:**
  - [ ] The viewport export has no scale limit.
  - [ ] Zoom stays within 50 to 400 and moves in steps of 25.
  - [ ] Double tap toggles fit width and 100 percent.
  - [ ] The level is announced as text after each change.
  - [ ] The level is restored when the document reopens.
  - [ ] The toolbar does not scale with a pinch.
- **Test plan:** Tests (new): `viewport_has_no_max_scale` (reads the exported viewport and expects no `maximumScale` or `userScalable` false), `clamp_20_gives_50`, `clamp_500_gives_400`, `step_100_in_gives_125`, `double_tap_toggles_fit_and_100`, `reset_ctrl_0`, `level_text_announced`, `level_restored_per_document`, `cap_200_documents_drops_oldest`, `toolbar_not_scaled`, `ink_canvas_touch_action_none_documented` (documents current behavior).
- **Sources:** `apps/web/app/layout.tsx` (viewport), `apps/web/app/globals.css` (lines 488 to 500, 650 to 664, 820 to 835), `apps/web/src/ui/InkPad.tsx` and `apps/web/src/lib/motion.tsx` (read).
- **Baseline:** `[~]` browser pinch is not blocked and inputs are 16 px on touch (verified); in app document zoom, reset, per document memory and the status text are `[ ]`; the ink canvas blocks page pinch with `touch-action: none` (verified).
- **Arabic and RTL:** The level text uses the chosen digits; pinch and double tap behave the same in right to left; fit width uses the document's own direction.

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
- **What it does:** Reduced motion for zoom and scroll. A global CSS rule already exists; the gap is JavaScript animation and an in app switch.
- **Rules and edge cases:**
  1. Verified in `globals.css`: under `prefers-reduced-motion: reduce` every element gets animation duration 0.01 ms, one iteration, transition duration 0.01 ms and `scroll-behavior: auto`; the `html.theme-e-ink` class sets animation and transition off for all elements too (lines 892 to 930).
  2. Verified in `motion.tsx`: JavaScript animations bypass those CSS rules, so each one is gated by the synchronous `motionOK()` gate, which is false on the server, under reduced motion, or with the e-ink class; the stagger step is 0.04 s and its largest delay 0.26 s.
  3. Verified: `html` has `overscroll-behavior-y: none` (no rubber band at page level); one container sets `overscroll-behavior-x: contain` (line 705); only 2 media blocks mention reduced motion in the file, and one is a hover effect gated on `no-preference`.
  4. Verified gap: no in app reduced motion switch was found in the settings page or schema (grep for reduce motion names found none), so the only way to turn motion off is the OS setting or e-ink theme.
  5. Rule: zoom changes are instant when `motionOK()` is false, and animate for at most 150 ms when it is true (proposal).
  6. Rule: smooth scrolling is never turned on for zoom and fit actions; they jump to the new position.
  7. Rule: an in app setting 'Reduce motion' with values System (default), On, Off (proposal) sets a class `reduce-motion` on html that has the same effect as the media query, and `motionOK()` reads it.
  8. Rule: the zoom code uses `motionOK()` only; it does not add its own check.
  9. Rule: tests run each case with the flag both ways: system on, system off, in app On, in app Off.
- **Data:** Proposed `user_settings.reduce_motion` text enum system, on, off (placeholder migration); class on html.
- **API and events:** `motionOK()` reads the class and the media query (extend).
- **UI:** Settings: Reduce motion with 3 choices and a description; zoom changes show no transition when on.
- **Repo placement:** `packages/core/src/zoom/motion.ts` (new), tests `packages/core/tests/motion.test.ts` (new)
- **Dependencies:** SYS-001
- **Acceptance:**
  - [ ] With the OS flag on, zoom changes take no visible transition.
  - [ ] With the in app switch On and the OS flag off, the same holds.
  - [ ] With Off and the OS flag on, the OS flag still wins (never forces motion).
  - [ ] Scroll behavior is auto in all cases for zoom actions.
  - [ ] The e-ink theme has no motion.
- **Test plan:** Tests (new): `media_reduce_stops_css_transitions` (computed style 0.01 ms), `motion_ok_false_on_server`, `motion_ok_false_with_eink_class`, `motion_ok_false_with_reduce_class` (after change), `os_flag_wins_over_in_app_off`, `zoom_instant_when_motion_off`, `zoom_150ms_max_when_motion_on`, `scroll_behavior_auto_on_zoom`, `setting_default_system`, `stagger_max_delay_0_26`.
- **Sources:** `apps/web/app/layout.tsx` (viewport), `apps/web/app/globals.css` (lines 488 to 500, 650 to 664, 820 to 835), `apps/web/src/ui/InkPad.tsx` and `apps/web/src/lib/motion.tsx` (read).
- **Baseline:** `[~]` the global CSS rule, the e-ink kill switch and the `motionOK()` gate exist (verified); the in app setting and zoom specific timing are `[ ]`.
- **Arabic and RTL:** Setting labels exist in Arabic; nothing is direction specific.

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
