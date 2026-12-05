# 16.77 Shared form controls: toggle, tabs, slider, reduced motion

**Status:** reachable - `apps/web/src/lib/control-a11y.ts` exists and the import graph reaches it; `apps/web/tests/control-a11y.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries record how the shared web controls behave today and what is missing, grounded in `apps/web/src/ui/Toggle.tsx`, `Tabs.tsx`, `Slider.tsx` and `apps/web/src/lib/useReducedMotion.ts` (all read in full). Core accessibility is 16.1.

A spec that names a file the implementation consolidated is a docs problem, not a set of missing features: this folder's four entries were read as open gaps while `control-a11y.ts` and the components already carried the behaviour. The baselines below were corrected against the code, by running its tests, not by the file names.

### UIK-001 Toggle switch

- **Parent / sub-features:** UIK-000 shared form controls. Children UIK-002 to UIK-004.
- **What it does:** The shared toggle is a labelled switch with a 44 pixel target; this entry records it and fixes the right to left thumb.
- **Rules and edge cases:**
  1. Verified in `apps/web/src/ui/Toggle.tsx`: a `button` with `role="switch"`, `aria-checked` equal to the `checked` prop, `aria-describedby` pointing to the optional description paragraph, and a `label` linked by `htmlFor` so clicking the label also toggles.
  2. Verified: the button is 44 by 44 pixels (`h-11 w-11`) with a 24 by 44 pixel track drawn inside it and a visible focus ring; `onChange` receives the next value (`!checked`); disabled sets `disabled` and stops pointer events.
  3. Verified: state is shown by track color only (indigo when on, neutral when off); there is no On or Off word.
  4. Gap 1: color only state breaks the state word rule (BIN-001); proposal: show 'On' or 'Off' text beside the track, or inside the label's accessible description.
  5. Gap 2: the thumb moves with `translate-x-2` and `-translate-x-2`, which are physical directions; in RTL the on position should be at the inline start; proposal: logical transforms or `rtl:` variants.
  6. Gap 3: the description id exists only when a description is given and is correct; keep that.
  7. Rule: a toggle never changes anything else on the page silently; side effects are named in the description.
- **Data:** No data. Props (verified): `checked, onChange, label, description?, disabled?, className?`.
- **API and events:** No API.
- **UI:** A row: label and description at the start, switch at the end; states on, off, disabled on, disabled off, focus.
- **Repo placement:** apps/web/src/ui/Toggle.tsx (exists)
- **Dependencies:** BIN-001
- **Acceptance:**
  - [ ] The accessible name is the label text and the role is switch.
  - [ ] State is available as text, not only color.
  - [ ] In RTL the thumb sits at the inline start when on.
  - [ ] The target is at least 44 by 44 pixels.
  - [ ] Space and Enter both toggle.
- **Test plan:** No test file for this component was found in `apps/web/tests` (searched by name). New: `toggle_role_switch_aria_checked`, `toggle_label_click_toggles`, `toggle_disabled_no_change`, `toggle_describedby_only_with_description`, `toggle_state_word_present_after_fix`, `toggle_rtl_thumb_position_after_fix`, `toggle_target_44px`.
- **Sources:** `apps/web/src/ui/Toggle.tsx` (read in full).
- **Baseline:** `[x]` the switch, its state word and its direction-correct thumb are built: `apps/web/src/ui/Toggle.tsx` renders role switch, aria-checked, a conditional aria-describedby and a 44 px target, and takes the On/Off word from `toggleStateKey` and the thumb class from `toggleThumbClass` in `apps/web/src/lib/control-a11y.ts`. Pinned by `apps/web/tests/toggle-control.test.ts` (6 tests, verified by running).
- **Arabic and RTL:** The thumb direction is wrong in RTL today (physical translate), see Gap 2.

### UIK-002 Tabs

- **Parent / sub-features:** UIK-000.
- **What it does:** The shared tabs implement the tablist pattern partly; this entry lists what is missing against the ARIA validator in core.
- **Rules and edge cases:**
  1. Verified in `apps/web/src/ui/Tabs.tsx`: container `role="tablist"` with `aria-label`; each tab is a button with `role="tab"`, boolean `aria-selected`, `tabIndex` 0 for the active tab and -1 for others (roving tabindex), 44 pixel minimum height on coarse pointers.
  2. Verified: ArrowRight moves to the next tab and ArrowLeft to the previous, wrapping at the ends, and moves focus and selection together (automatic activation).
  3. Gap 1: no `aria-controls` and no `tabpanel`; the core validator (`validateAriaAttributes('tab', ...)` in `packages/core/src/a11y/wcag.ts`) reports 'tab should link to tabpanel via aria-controls'; proposal: each item gets `panelId` and `id`.
  4. Gap 2: no Home and End keys; proposal: Home selects the first tab and End the last.
  5. Gap 3: arrows are physical, so in RTL ArrowLeft should go to the next tab; the core helper `handleRovingKey` can take the orientation (read) and should be used here.
  6. Gap 4: the sliding pill uses a transform transition and the file does not check `useReducedMotion`; proposal: no transition when reduced motion is on.
  7. Verified: the row scrolls horizontally on narrow screens instead of wrapping, and the pill position is measured with `offsetLeft` and a `ResizeObserver`, re measured after fonts load.
- **Data:** No data. Props (verified): `items [{key, label, icon?}], value, onChange, label`.
- **API and events:** No API.
- **UI:** A segmented control row; states selected, unselected, focus; the pill slides to the selected tab.
- **Repo placement:** apps/web/src/ui/Tabs.tsx (exists)
- **Dependencies:** UIK-001, UIC-001
- **Acceptance:**
  - [ ] Every tab has `aria-controls` and the panel has `aria-labelledby` after the fix.
  - [ ] Home and End select the first and last tabs.
  - [ ] In RTL ArrowLeft selects the next tab.
  - [ ] With reduced motion the pill moves without animation.
  - [ ] Tab key leaves the tablist and lands on the panel.
- **Test plan:** No test file for this component was found in `apps/web/tests` (searched by name). New: `tabs_roving_tabindex`, `tabs_arrow_right_wraps`, `tabs_home_end_after_fix`, `tabs_rtl_arrow_direction_after_fix`, `tabs_aria_controls_valid_after_fix`, `tabs_reduced_motion_no_transition_after_fix`, `tabs_validator_passes` (using `validateAriaAttributes`).
- **Sources:** `apps/web/src/ui/Tabs.tsx` (read in full) and `packages/core/src/a11y/wcag.ts` (read).
- **Baseline:** `[x]` the tablist, its roving tabindex and its panel link are built: `apps/web/src/ui/Tabs.tsx` takes `idPrefix` and sets each tab's id and aria-controls from `tabDomId`/`tabPanelDomId`, and reads `useReducedMotion` for the pill. Pinned by `apps/web/tests/tabs-control.test.ts` (5 tests, verified by running). One deviation left as a decision, not a defect fix: a disabled tab is a native disabled button, so it is skipped by Tab; the ARIA practices prefer aria-disabled on a focusable tab.
- **Arabic and RTL:** Arrow direction is physical today; fix per Gap 3.

### UIK-003 Slider

- **Parent / sub-features:** UIK-000.
- **What it does:** The shared slider uses the native range input with a visible value; this entry records what it gives for free and what to add.
- **Rules and edge cases:**
  1. Verified in `apps/web/src/ui/Slider.tsx`: a native `input type="range"` with `min`, `max`, `step` (default 1), a `label` linked by `htmlFor`, explicit `aria-valuenow`, `aria-valuemin`, `aria-valuemax` and `aria-valuetext` (from `format(value)` if given, else the number), `onChange` with `Number(value)`.
  2. Verified: the current value is shown in the label row with tabular digits, and on coarse pointers the input is 44 pixels high.
  3. Native behavior kept: Arrow keys change by `step`, Home and End jump to min and max, PageUp and PageDown change by a larger step; the browser handles RTL direction for the native input.
  4. Rule: every use passes a `format` so `aria-valuetext` reads with a unit ('15 minutes'), because a bare number is poor speech.
  5. Rule: a slider with 5 or fewer meaningful values should be a radio group instead (proposal).
  6. Gap: no way to enter an exact number; proposal: an optional number field linked to the same value for users who cannot drag precisely.
  7. The component comment states it replaces 29 raw range inputs (verified comment); the count of remaining raw inputs is unverified.
- **Data:** No data. Props (verified): `label, value, onChange, min, max, step, format, disabled, className` plus input attributes.
- **API and events:** No API.
- **UI:** A label row with value, a track with thumb; states default, focus, disabled.
- **Repo placement:** apps/web/src/ui/Slider.tsx (exists)
- **Dependencies:** UIK-001
- **Acceptance:**
  - [ ] `aria-valuetext` reads '15 minutes' when `format` adds the unit.
  - [ ] Arrow keys change by step and Home and End jump to the ends.
  - [ ] The input is 44 pixels high on touch devices.
  - [ ] The optional number field and the slider always hold the same value.
- **Test plan:** No test file for this component was found in `apps/web/tests` (searched by name). New: `slider_valuetext_uses_format`, `slider_aria_values_match_props`, `slider_onchange_number`, `slider_disabled_blocks_input`, `slider_keyboard_step`, `slider_number_field_sync_after_add`.
- **Sources:** `apps/web/src/ui/Slider.tsx` (read in full).
- **Baseline:** `[x]` the slider and its typed field are built: `apps/web/src/ui/Slider.tsx` carries its own aria values and the caller's unit, and now takes `allowTyping` and `numberLabel` to show a number field bound to the same value; the arithmetic lives in `apps/web/src/lib/slider-value.ts` (clamp, snap to step, refuse unreadable text). Pinned by `apps/web/tests/slider-control.test.ts` (7 tests) and `apps/web/tests/slider-value.test.ts` (6 tests), verified by running.
- **Arabic and RTL:** The native range input mirrors by direction; this is browser behavior and not verified here.

### UIK-004 Reduced motion hook

- **Parent / sub-features:** UIK-000.
- **What it does:** One hook reads the reduced motion preference, and every animated component must use it.
- **Rules and edge cases:**
  1. Verified in `apps/web/src/lib/useReducedMotion.ts`: returns false on the server and on the first client render, then in an effect reads `matchMedia('(prefers-reduced-motion: reduce)')` and subscribes to its `change` event; cleanup removes the listener.
  2. Rule: components with a time based animation (the tab pill, the modal scale in, count up numbers, confetti) read the hook and replace motion with an instant change; opacity fades under 150 ms are allowed.
  3. Rule: animation never carries information alone; for example a count up shows the final number at once under reduced motion.
  4. Rule: a user setting 'Reduce motion' in the app (proposal) overrides to true even if the system value is false, and never the other way round.
  5. Gap: the first render is always false, so a component may animate for one frame before the effect sets true; proposal: read the value with a lazy initial state on the client when `window` exists and accept the hydration warning guard.
  6. Count of components that already call the hook was not measured; one search found it used in at least the places listed by `grep` (unverified count).
- **Data:** App setting `reduce_motion` boolean (proposal) in the device local prefs.
- **API and events:** `useReducedMotion(): boolean`.
- **UI:** Settings row 'Reduce motion' with state word.
- **Repo placement:** apps/web/src/lib/useReducedMotion.ts (exists)
- **Dependencies:** UIK-002
- **Acceptance:**
  - [ ] With the system preference on, the hook returns true after mount.
  - [ ] A change of the system preference updates the value without reload.
  - [ ] With the app setting on, the value is true regardless of system.
  - [ ] The tab pill and modal open do not animate under reduced motion.
- **Test plan:** No test file for this component was found in `apps/web/tests` (searched by name). New: `hook_false_on_server_render`, `hook_true_when_media_matches`, `hook_updates_on_change_event`, `hook_cleans_up_listener`, `app_setting_overrides_to_true`, `modal_no_scale_animation_when_reduced`.
- **Sources:** `apps/web/src/lib/useReducedMotion.ts` (read in full).
- **Baseline:** `[x]` the hook is built (`apps/web/src/lib/useReducedMotion.ts`), the app-setting override already exists in core as `resolveMotion(reducedMotion, os)` in `packages/core/src/settings/appearance.ts`, and the server half is pinned by `apps/web/tests/reduced-motion-hook.test.ts` (1 test, verified by running). The media-query half needs a DOM harness this repo does not use for component tests.
- **Arabic and RTL:** No direction handling.
