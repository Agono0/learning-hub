# 16.70 Transitions and navigation animation

**Status:** reachable - `apps/web/src/lib/motion.tsx` exists and the import graph reaches it; `packages/core/tests/catalog.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover screen transitions and motion rules with a reduced motion path. Core accessibility is 16.1.

### TRN-001 Transition catalog

- **Parent / sub-features:** TRN-000 transitions. Children TRN-002 to TRN-008.
- **What it does:** A catalog lists each transition, duration and reduced motion version.
- **Rules and edge cases:**
  1. Durations under 300 ms (proposal).
  2. Reduced version is a fade or none.
  3. Table in spec.
  4. No parallax.
  5. Review per release.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/transitions/catalog.ts` (new), tests `packages/core/tests/catalog.test.ts` (new)
- **Dependencies:** SYS-001
- **Acceptance:**
  - [ ] Each has reduced version.
- **Test plan:** Review.
- **Sources:** our design
- **Baseline:** `[~]` the catalog is now owned by `packages/core/src/transitions/catalog.ts` (verified by running, 4 cases in `packages/core/tests/catalog.test.ts`): `TRANSITIONS` holds one row per transition with its duration and its reduced version, `overBudgetIds` is empty because `MAX_TRANSITION_MS` (300) is checked over the table, `durationFor` gives a fade a short 120 ms and a `none` zero so reduced motion means less motion rather than a faster animation, and `NO_PARALLAX` records that the app uses none. Still open: no surface reads the catalog, so the durations in the screens are still their own.
- **Arabic and RTL:** no direction-specific behavior.

### TRN-002 Screen change focus rules

- **Parent / sub-features:** TRN-001.
- **What it does:** After a transition focus lands on the new screen heading.
- **Rules and edge cases:**
  1. Heading focus.
  2. Announce title.
  3. Back restores trigger focus.
  4. Test.
  5. No focus loss.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/transitions/focus.ts` (new), tests `packages/core/tests/focus.test.ts` (new)
- **Dependencies:** TRF-002
- **Acceptance:**
  - [ ] Heading focused.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TRN-003 Page turn animation

- **Parent / sub-features:** TRN-001.
- **What it does:** Page turns animate with a setting and instant when reduced.
- **Rules and edge cases:**
  1. Slide, fade, none.
  2. Default fade.
  3. Setting.
  4. Reduced forces none.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/transitions/page.ts` (new), tests `packages/core/tests/page.test.ts` (new)
- **Dependencies:** PTN-001
- **Acceptance:**
  - [ ] Reduced forces none.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[~]` the page turn is now owned by `packages/core/src/transitions/page.ts` (verified by running, 3 cases in `packages/core/tests/page.test.ts`): `PAGE_TURN_STYLES` is slide, fade and none with `DEFAULT_PAGE_TURN` a fade, `pageTurnStyle` uses the reader's choice and forces `none` when motion is reduced, and `pageTurnMs` is zero for an instant turn. Still open: the reader is not built and no screen uses the style.
- **Arabic and RTL:** no direction-specific behavior.

### TRN-004 Modal and sheet motion

- **Parent / sub-features:** TRN-001.
- **What it does:** Sheets slide short distances and respect reduced motion.
- **Rules and edge cases:**
  1. Distance cap.
  2. Fade alt.
  3. Gesture dismiss with alternative.
  4. Scrim.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/transitions/sheets.ts` (new), tests `packages/core/tests/sheets.test.ts` (new)
- **Dependencies:** TRF-006
- **Acceptance:**
  - [ ] Fade alt works.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[~]` the sheet motion is now owned by `packages/core/src/transitions/sheets.ts` (verified by running, 4 cases in `packages/core/tests/sheets.test.ts`): `sheetDistance` caps the travel at `SHEET_DISTANCE_CAP_PX` (24), `sheetMotion` fades when motion is reduced, `dismissalRoutes` always includes a button and Escape as well as the gesture, and `SHEET_HAS_SCRIM` records the scrim. Still open: no sheet uses it, so nothing caps the distance on a real screen yet.
- **Arabic and RTL:** no direction-specific behavior.

### TRN-005 Loading and progress motion

- **Parent / sub-features:** TRN-001.
- **What it does:** Spinners have text and stop under reduced motion with a static form.
- **Rules and edge cases:**
  1. Static indicator.
  2. Text.
  3. No infinite flash.
  4. Test.
  5. Docs.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/transitions/loading.ts` (new), tests `packages/core/tests/loading.test.ts` (new)
- **Dependencies:** HLD-004
- **Acceptance:**
  - [ ] Static form exists.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TRN-006 List reorder and drag motion

- **Parent / sub-features:** TRN-001.
- **What it does:** Reorder shows position without heavy animation.
- **Rules and edge cases:**
  1. Placeholder gap.
  2. Reduced instant.
  3. Keyboard reorder.
  4. Announce.
  5. Test.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/transitions/reorder.ts` (new), tests `packages/core/tests/reorder.test.ts` (new)
- **Dependencies:** GSM-002
- **Acceptance:**
  - [ ] Instant when reduced.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TRN-007 Haptic and motion pairing

- **Parent / sub-features:** TRN-001.
- **What it does:** Motion cues pair with haptics only when enabled.
- **Rules and edge cases:**
  1. Setting.
  2. No motion only info.
  3. Test.
  4. Docs.
  5. Review.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/transitions/pairing.ts` (new), tests `packages/core/tests/pairing.test.ts` (new)
- **Dependencies:** HGT-001
- **Acceptance:**
  - [ ] No motion only info.
- **Test plan:** Review.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TRN-008 Motion tests

- **Parent / sub-features:** TRN-001.
- **What it does:** Tests that motion obeys the real gates: the CSS reduced motion rule, the synchronous JS gate and the stagger limits.
- **Rules and edge cases:**
  1. Verified in `apps/web/src/lib/motion.tsx`: `motionOK()` returns false on the server, when `window.matchMedia('(prefers-reduced-motion: reduce)')` matches, or when `<html>` has the class `theme-e-ink`; otherwise true; it is synchronous on purpose.
  2. Verified: `STAGGER_STEP_S` is 0.04 (40 ms per child) and `STAGGER_MAX_DELAY_S` is 0.26, so the slowest child starts under 300 ms; the clay spring is stiffness 400, damping 28; the ease is `[0.34, 1.56, 0.64, 1]`.
  3. Verified in `apps/web/src/lib/useReducedMotion.ts`: the hook starts false on the first frame and updates in an effect and on the media query `change` event, so it must not drive layout effects; JS animations use `motionOK`.
  4. Verified in `globals.css` (about line 824): under reduced motion all animation and transition durations become 0.01 ms with iteration count 1; the e-ink theme does the same.
  5. Verified in `Toast.tsx`: enter uses `animate-fade-in-up` and exit a 180 ms transition; both are covered by the CSS rule.
  6. Rule: SSR renders the final state; the first client render matches it (`initial={false}`), tested with `renderToString` (the file says 38 such tests exist; count unverified).
  7. Rule: every transition on the TRN-001 catalog is checked for transform and opacity only, and a duration at most 300 ms for enter and 200 ms for exit (proposal).
  8. Rule: focus after a screen change goes to the page heading (TRN-002) in the same frame as the transition starts, regardless of motion.
- **Data:** Fixture `motion-cases.json`: `{reducedMotion: bool, theme: 'default'|'theme-e-ink', ssr: bool, expectedMotionOK: bool}`.
- **API and events:** `motionOK()`, `staggerDelay(index)` (exist).
- **UI:** Test only.
- **Repo placement:** `packages/core/src/transitions/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** TRN-001
- **Acceptance:**
  - [ ] motionOK is false in the 3 listed cases and true otherwise.
  - [ ] staggerDelay(100) is 0.26 or less.
  - [ ] With reduced motion, a computed transition duration of every catalog item is under 1 ms.
  - [ ] SSR output has no hidden inline style.
  - [ ] Focus lands on the heading with motion on and off.
- **Test plan:** Named cases: `motionok_false_on_server`, `motionok_false_reduced`, `motionok_false_eink`, `motionok_true_default`, `stagger_delay_clamped_0_26`, `stagger_step_0_04`, `css_reduced_motion_0_01ms`, `toast_exit_180ms_collapses_under_reduced`, `ssr_final_state_no_hidden_style`, `focus_heading_same_frame`, `usereducedmotion_updates_on_change`.
- **Sources:** `apps/web/src/lib/motion.tsx`, `apps/web/src/lib/useReducedMotion.ts`, `apps/web/app/globals.css` (about lines 822 to 830) and `apps/web/src/ui/Toast.tsx` (read).
- **Baseline:** `[~]` the JS gate, the CSS rule and stagger limits exist (verified); the catalog duration tests and focus tests are `[ ]`.
- **Arabic and RTL:** no direction-specific behavior.
