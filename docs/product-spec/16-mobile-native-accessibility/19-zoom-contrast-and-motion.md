# 16.19 Zoom, magnifier, contrast and motion

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover seeing the interface larger and clearer: zoom, text scale, magnifier, contrast and motion. Core accessibility is 16.1.

### MAG-001 Page zoom that never breaks layout
- **Parent / sub-features:** MAG-000 zoom. Children MAG-002 to MAG-008.
- **What it does:** Pinch, keyboard and menu zoom from 50 to 400 percent on reading and study pages, with reflow so no horizontal scroll appears at 200 percent.
- **Rules and edge cases:**
  1. Zoom steps are 50, 75, 100, 125, 150, 200, 300, 400 percent (proposal).
  2. At 200 percent the page reflows to one column with no horizontal scroll, matching the web reflow rule.
  3. Zoom is per device and per surface, stored locally, and never synced.
  4. Browser or OS zoom is respected and the app zoom starts from it.
  5. Zoom does not change the stored ink coordinates, only the view.
  6. A reset action returns to 100 percent in one tap or Ctrl 0.
- **Data:** `zoom_prefs` in local storage keyed by surface.
- **API and events:** none; event `a11y.zoom_changed` stays local.
- **UI:** a zoom control in the reading toolbar and the settings page.
- **Repo placement:** `packages/core/src/a11y/zoom.ts` (new), tests `packages/core/tests/zoom.test.ts` (new)
- **Dependencies:** ['A11-001', 'INK-001']
- **Acceptance:**
  - [ ] Eight zoom steps work on reading and study.
  - [ ] No horizontal scroll at 200 percent.
  - [ ] Ink stays aligned at every step.
  - [ ] Reset works from keyboard.
- **Test plan:** unit on step logic, manual at 200 and 400 percent on 320 px width.
- **Sources:** WCAG 1.4.4 and 1.4.10 reflow rule (spec text, not fetched here; unverified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### MAG-002 Text only enlargement
- **Parent / sub-features:** MAG-001.
- **What it does:** A setting scales text without scaling images or ink, up to 200 percent, for readers who want big text and a stable page.
- **Rules and edge cases:**
  1. Text scale uses a root font size variable, not per component overrides.
  2. Icons that carry words scale with text; decorative icons do not.
  3. Truncated text must expose its full text on focus or in a tooltip at every scale.
  4. Buttons grow in height, never clip their label.
  5. The setting applies at once with no reload.
  6. A preview line in settings shows the effect.
- **Data:** `prefs.text_scale` number, local.
- **API and events:** none.
- **UI:** a slider with steps and a preview line.
- **Repo placement:** `packages/core/src/a11y/text-scale.ts` (new), tests `packages/core/tests/text-scale.test.ts` (new)
- **Dependencies:** ['MAG-001']
- **Acceptance:**
  - [ ] Text scales to 200 percent without clipping.
  - [ ] Images and ink stay unscaled.
  - [ ] Truncated text is reachable.
  - [ ] Preview shows live.
- **Test plan:** visual check of ten screens at 200 percent, unit on the variable.
- **Sources:** our design, `apps/web/src/ui` styles (verified exist).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### MAG-003 Pinch zoom on ink and images
- **Parent / sub-features:** MAG-001.
- **What it does:** Two finger pinch zooms around the pinch center on ink pages and images, with a floor and a ceiling and no drawing during a pinch.
- **Rules and edge cases:**
  1. A second finger down cancels the stroke in progress and discards it.
  2. The pinch center stays fixed under the fingers.
  3. Zoom is clamped to 25 and 500 percent for ink pages (proposal).
  4. Double tap toggles fit width and 200 percent.
  5. Pan inertia respects reduced motion by stopping at release.
  6. Pencil input never pinches, only touch does.
- **Data:** view state only.
- **API and events:** none.
- **UI:** gestures on the canvas.
- **Repo placement:** `apps/web/src/ink/pinch.tsx` (new), tests `apps/web/tests/pinch.test.ts` (new)
- **Dependencies:** ['MAG-001', 'IKT-001']
- **Acceptance:**
  - [ ] A pinch cancels a stroke cleanly.
  - [ ] Center stays fixed.
  - [ ] Clamp limits hold.
  - [ ] Pencil does not pinch.
- **Test plan:** gesture simulation test, manual on a tablet.
- **Sources:** `apps/web/src/ui/InkPad.tsx` (verified, no pinch today).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** pan direction is physical, not reading direction.

### MAG-004 Magnifier lens for fine ink
- **Parent / sub-features:** MAG-001.
- **What it does:** A movable lens shows a 3x view under the pencil for precise writing without zooming the page.
- **Rules and edge cases:**
  1. The lens sits offset from the pencil tip and avoids the writing hand side.
  2. It is off by default and toggled in the ink toolbar.
  3. Lens strokes land at page coordinates, not lens coordinates.
  4. The lens hides during a pinch.
  5. It is not offered when reduced motion is on only if it animates; a static lens stays available.
  6. Lens cost must stay under the frame budget in IRQ-001.
- **Data:** toggle in local prefs.
- **API and events:** none.
- **UI:** a circular lens with a close control.
- **Repo placement:** `packages/core/src/ink/lens.ts` (new), tests `packages/core/tests/lens.test.ts` (new)
- **Dependencies:** ['MAG-003', 'IRQ-001']
- **Acceptance:**
  - [ ] Lens strokes land correctly.
  - [ ] The lens avoids the hand side.
  - [ ] Toggle is persistent.
  - [ ] Frame budget holds.
- **Test plan:** manual with pencil, frame timing check.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** hand side follows the writing hand setting, not language.

### MAG-005 High contrast and forced colors
- **Parent / sub-features:** MAG-001.
- **What it does:** The app honors forced colors and offers its own high contrast theme with contrast of at least 7 to 1 for text.
- **Rules and edge cases:**
  1. Forced colors mode keeps borders on every control and focus ring.
  2. The own theme sets text to at least 7 to 1 and controls to 4.5 to 1 (proposal).
  3. Charts use patterns as well as color.
  4. Ink colors are mapped to a high contrast palette only in the UI, never changed in stored data.
  5. The theme follows the OS setting until the user picks one.
  6. A contrast audit runs in tests on the tokens.
- **Data:** `prefs.theme`.
- **API and events:** none.
- **UI:** a theme selector with three options.
- **Repo placement:** `packages/core/src/a11y/contrast.ts` (new), tests `packages/core/tests/contrast.test.ts` (new)
- **Dependencies:** ['A11-004']
- **Acceptance:**
  - [ ] Forced colors keeps borders and focus.
  - [ ] Tokens meet the ratios.
  - [ ] Charts have patterns.
  - [ ] Stored ink is unchanged.
- **Test plan:** token contrast test, forced colors manual run.
- **Sources:** WCAG contrast criteria (unverified, not fetched).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### MAG-006 Reduce motion and transparency
- **Parent / sub-features:** MAG-001.
- **What it does:** One setting removes parallax, long animations and blur, and keeps state changes understandable without motion.
- **Rules and edge cases:**
  1. Transitions over 200 ms become fades or instant changes.
  2. Auto playing loops stop and show a play control.
  3. Blur and translucent panels become solid.
  4. Progress still shows through text, not only motion.
  5. The setting reads the OS value first.
  6. Every motion in the spec lists its reduced alternative.
- **Data:** `prefs.reduce_motion`.
- **API and events:** none.
- **UI:** a toggle with a short explanation.
- **Repo placement:** `packages/core/src/a11y/motion.ts` (new), tests `packages/core/tests/motion.test.ts` (new)
- **Dependencies:** ['A11-005']
- **Acceptance:**
  - [ ] OS setting is read.
  - [ ] Loops stop.
  - [ ] Panels become solid.
  - [ ] Every motion has an alternative listed.
- **Test plan:** CSS media query test, manual pass.
- **Sources:** existing `prefers-reduced-motion` use in web styles (to verify with grep before build; unverified).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### MAG-007 Cursor and focus size
- **Parent / sub-features:** MAG-001.
- **What it does:** Focus rings and pointer size can be made larger for low vision, on web and desktop.
- **Rules and edge cases:**
  1. Focus ring is at least 2 px with a 3 to 1 contrast against both sides (proposal).
  2. A large ring option draws 4 px.
  3. A large pointer applies only inside app surfaces we draw.
  4. Focus is never hidden by sticky bars; scroll padding accounts for them.
  5. Ring color follows the theme and forced colors.
  6. A test tabs through ten screens and checks ring visibility.
- **Data:** `prefs.focus_size`.
- **API and events:** none.
- **UI:** a focus size selector.
- **Repo placement:** `packages/core/src/a11y/focus-size.ts` (new), tests `packages/core/tests/focus-size.test.ts` (new)
- **Dependencies:** ['MAG-005']
- **Acceptance:**
  - [ ] Ring reaches the stated size.
  - [ ] Sticky bars never hide focus.
  - [ ] Option persists.
  - [ ] Tab test passes.
- **Test plan:** tab walk test, manual.
- **Sources:** WCAG 2.4.7 and 2.4.11 (unverified, not fetched).
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### MAG-008 Zoom and accessibility evidence in release checks
- **Parent / sub-features:** MAG-001.
- **What it does:** Every release runs a zoom, contrast and motion checklist and keeps the result as a file in the repo.
- **Rules and edge cases:**
  1. The checklist lists ten key screens and four settings.
  2. Results are stored as a markdown file per release under `docs/a11y/`.
  3. A failure blocks the release label, not the merge.
  4. Failures name the screen and the setting.
  5. The checklist is run by a person and, where possible, a script.
  6. No result is stored from a tool that was not run.
- **Data:** markdown files only.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/a11y/release-check.ts` (new), tests `packages/core/tests/release-check.test.ts` (new)
- **Dependencies:** ['A11-009', 'TST-001']
- **Acceptance:**
  - [ ] Checklist exists with ten screens.
  - [ ] Results stored per release.
  - [ ] Failures block the label.
  - [ ] Only real runs are recorded.
- **Test plan:** dry run on one build.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
