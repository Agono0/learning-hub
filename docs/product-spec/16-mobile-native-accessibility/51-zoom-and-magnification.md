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
- **What it does:** Zoom in split view and several windows. The app has no split view and no in app zoom today; this defines the state so both get it right.
- **Rules and edge cases:**
  1. Verified: no per pane or per document zoom exists (no zoom state found in `apps/web/src` or the db schema); the only zoom is the browser's own, which is per site and per window, not per pane.
  2. Rule: zoom is stored per (document id, pane slot) with slots 'main' and 'side'; opening a document in the side pane starts at that document's saved main level.
  3. Rule: panes are independent by default; the option 'Link zoom' (off by default) makes a change in one pane set the same level in the other within one frame.
  4. Rule: when linked, the level is clamped to the range of both panes (50 to 400), so a pane that is at its limit does not block the other; the other pane still moves.
  5. Rule: a window resize does not change the level; it only changes the fit width value if the pane is in fit mode.
  6. Rule: closing a pane saves its level for the document; reopening it restores it.
  7. Rule: the zoom level text for each pane is readable by a screen reader as 'Left pane 150 percent'; the focus order moves between panes with a named shortcut.
  8. Rule: on a phone width (under 640 px, proposal) split view is off and only the main slot exists.
- **Data:** Local `paneZoom: {[docId]: {main?: {level, fit}, side?: {level, fit}}}`, `linkZoom: boolean`; no server data.
- **API and events:** Pure `applyZoom(state, pane, level, linked)` returning the new state (new); event `zoom.link_changed {on}`.
- **UI:** Each pane header shows its level and a menu; a Link zoom toggle in the split toolbar.
- **Repo placement:** `packages/core/src/zoom/split.ts` (new), tests `packages/core/tests/split.test.ts` (new)
- **Dependencies:** DSK-003
- **Acceptance:**
  - [ ] Two panes of the same document can hold 100 and 200 percent at once.
  - [ ] With link on, a change to 150 in the left pane makes the right pane 150.
  - [ ] A resize from 1200 px to 900 px keeps both levels.
  - [ ] Closing and reopening a pane restores its level.
  - [ ] Under 640 px width only one pane exists.
- **Test plan:** Tests (new): `panes_independent_default` (left 200 leaves right 100), `link_syncs_150`, `link_clamps_400_each_side`, `resize_keeps_level`, `fit_mode_recomputes_on_resize`, `side_starts_at_main_level`, `close_saves_level`, `phone_width_no_split`, `announce_left_pane_150`, `link_toggle_not_persisted_per_doc` (it is a global setting).
- **Sources:** `apps/web/app/layout.tsx`, `apps/web/app/globals.css`, `apps/web/src/ui/InkPad.tsx`, `apps/web/src/lib/motion.tsx` (read).
- **Baseline:** `[ ]` no split view or app zoom exists (verified by search); the viewport allows browser zoom (verified).
- **Arabic and RTL:** Pane order follows the reading direction: the main pane is on the right in right to left; level text uses the chosen digits.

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
- **What it does:** The test plan for the whole zoom family, with named cases and the real facts the tests start from.
- **Rules and edge cases:**
  1. Group A, existing behavior (can be written now): `viewport_export_has_no_maximum_scale`, `viewport_fit_cover_present`, `html_text_size_adjust_100`, `input_font_16px_on_coarse_pointer` (computed style of `.input` is 16 px and 44 px high), `btn_min_height_44_on_coarse_pointer`, `reduced_motion_block_sets_001ms`, `ink_canvas_touch_action_none`.
  2. Group B, zoom state (new code): the cases named in ZMX-001 and ZMX-006: clamp 20 to 50 and 500 to 400, steps of 25, per document restore, 200 document cap, independent and linked panes.
  3. Group C, reflow and large text (ZMX-002, ZMX-005): at 200 percent browser zoom on a 1280 px window the layout has no horizontal scroll at 640 px effective width; the main reading column keeps its 15 px text (verified `.prose-hub`) and scales with the browser.
  4. Group D, gestures (ZMX-004): a two finger pinch over the ink canvas does not draw a stroke and does not zoom the page; a one finger drag draws; a palm touch is ignored (cases need a real device; mark them manual).
  5. Group E, motion (ZMX-007): the four flag combinations, each checking that the zoom change has no transition.
  6. Rule: every case that needs a real device or a screen magnifier is listed as manual with the device and the steps; the automated ones run in the existing web test runner without a browser where a computed style is not needed.
  7. Rule: a failure in Group A blocks release because it would stop people from zooming at all.
  8. Unverified: no web test in the repo checks the viewport or touch target sizes today (search by file name found none).
- **Data:** Test fixtures: viewport export object, a 3 page sample document, the CSS file text.
- **API and events:** No new API; helper `readViewport()` in tests.
- **UI:** No screen; a manual checklist table with device, steps and expected result.
- **Repo placement:** `packages/core/src/zoom/plan.ts` (new), tests `packages/core/tests/plan.test.ts` (new)
- **Dependencies:** ZMX-001
- **Acceptance:**
  - [ ] Group A has 7 cases and all pass on the current code.
  - [ ] Groups B and E have at least 10 named cases each.
  - [ ] Manual cases list device, OS version, steps and expected result.
  - [ ] A release is blocked if any Group A case fails.
- **Test plan:** This entry is the plan itself; the names above are the cases. Inputs and expected values: clamp(20)=50, clamp(500)=400, step(100,+1)=125, panes left 200 and right 100 stay as set, link 150 gives both 150, reduced motion gives duration 0.01 ms.
- **Sources:** `apps/web/app/layout.tsx`, `apps/web/app/globals.css`, `apps/web/src/ui/InkPad.tsx`, `apps/web/src/lib/motion.tsx` (read).
- **Baseline:** `[~]` Group A facts were read in the sources (verified, not run); the tests themselves and Groups B to E are `[ ]`.
- **Arabic and RTL:** Add Arabic cases: right to left page at 200 percent with no horizontal scroll, level text with Arabic digits, main pane on the right.
