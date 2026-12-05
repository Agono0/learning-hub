# 16.91 Progress bar and ring

**Status:** reachable - `apps/web/src/components/dashboard/TimerWidget.tsx` exists and the import graph reaches it; `packages/core/tests/inquiry-engine.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover `ProgressBar` and `ProgressRing`, read from `Progress.tsx` and their call sites. Five call sites pass a percent where a fraction is expected (by reading, not run). No test file was found by name.

### BRP-001 Progress bar contract and value scale

- **Parent / sub-features:** BRP-000 progress display. Children BRP-002, BRP-003.
- **What it does:** What `ProgressBar` takes and how its callers get the scale wrong in 5 places.
- **Rules and edge cases:**
  1. Verified `ProgressBar({value, label?, className?})`: `value` is a fraction 0 to 1; it is clamped to 0..1 (not a number or infinity gives 0), rounded to a whole percent, and the fill width is that percent with a 500 ms width transition.
  2. Verified: it renders `role=progressbar` with `aria-valuemin` 0, `aria-valuemax` 100, `aria-valuenow` as the rounded percent and `aria-label` only if the caller passes `label`.
  3. Verified by grep: 124 `<ProgressBar` lines exist and 12 carry `label=` on the same line; most callers are inside a visible text row, so some are named by neighboring text, but a bar with no name is announced as 'progress bar 62' only. The count is by line and is a lower bound for labels on later lines.
  4. Verified defect by reading, not run: 5 call sites pass a percent where a fraction is expected, so the bar is full for any value above 1 percent. `InquiryHUD.tsx` line 184 passes `sddsSearchEfficiencyRatio * 100` (the ratio is 0 to 1, schema `min 0 max 1`); `CognitiveApprenticeshipHUD.tsx` lines 183 and 193 pass `tacitExtractionRate * 100` and `fadingIndex * 100` (`fadingIndex` is documented 0.0 to 1.0); `InformationGapHUD.tsx` lines 148 and 165 pass `Math.round(x * 100)` of `gapSalienceIndex` and `priorKnowledgeLevel` (both documented 0.0 to 1.0). Example: ratio 0.40 gives value 40, clamped to 1, shown as 100 percent.
  5. Verified: the other HUD callers divide a 0 to 100 score by 100, which is correct; so the scale is a caller convention and nothing checks it.
  6. Rule: rename the prop use so the type tells the scale: `ProgressBar` keeps fraction `value`, and a new `percent` prop (0 to 100) is the only way to pass a percent; passing `value` above 1 logs a development warning and still clamps.
  7. Rule: fix the 5 sites by passing the fraction directly; the visible number next to each bar must equal `aria-valuenow`.
  8. Rule: `label` is required in the type (proposal); a visually shown title next to the bar is passed as the label.
- **Data:** No stored data; props `{value 0..1 | percent 0..100, label, className}`; ARIA values 0 to 100.
- **API and events:** `ProgressBar` and `ProgressRing` (exist); proposed `percent` prop and a dev warning for `value > 1`.
- **UI:** A bar 8 px high with an indigo fill; a numeric text beside it supplied by the caller.
- **Repo placement:** apps/web/src/ui/Progress.tsx (exists)
- **Dependencies:** BRP-002
- **Acceptance:**
  - [ ] `value` 0.4 gives `aria-valuenow` 40 and a 40 percent fill.
  - [ ] `value` 40 gives a warning in development and is clamped to 100.
  - [ ] The 5 listed sites show the real percent: ratio 0.40 shows 40, not 100.
  - [ ] A bar without a label fails the type check.
  - [ ] NaN gives 0.
- **Test plan:** Tests (new, `apps/web/tests/progress-bar.test.tsx`; none by that name found): `value_0_4_gives_valuenow_40`, `value_1_5_clamps_100`, `value_nan_gives_0`, `value_negative_gives_0`, `percent_40_gives_valuenow_40`, `value_40_warns_in_dev`, `rounding_0_995_gives_100`, `rounding_0_004_gives_0`, `inquiry_hud_ratio_0_4_shows_40` (fails today), `apprenticeship_fading_0_25_shows_25` (fails today), `information_gap_salience_0_6_shows_60` (fails today), `label_present_on_all_callers` (a ratchet, baseline 12 on the same line).
- **Sources:** `apps/web/src/ui/Progress.tsx` (read); call sites found by grep over `apps/web/src` and `apps/web/app` (124 `<ProgressBar` lines, 6 `<ProgressRing` lines); ranges read in `packages/core/src/inquiry/inquiry-engine.ts`, `apprenticeship/cognitive-apprenticeship-engine.ts` and `curiosity/information-gap-engine.ts`.
- **Baseline:** `[x]` the bar, the clamp and the ARIA values exist (verified); the `percent` prop, the warning, required labels and the 5 fixes are `[ ]`.
- **Arabic and RTL:** The number beside the bar uses the chosen digits; the fill grows from the right in right to left (see BRP-003).

### BRP-002 Progress ring and its names

- **Parent / sub-features:** BRP-001.
- **What it does:** What `ProgressRing` shows and where it is named.
- **Rules and edge cases:**
  1. Verified `ProgressRing({value, size = 48, label?})`: fraction 0 to 1 clamped, stroke width 5 px, the circle starts at the top (rotated -90 degrees), the arc length changes with a 500 ms transition, and the percent is drawn inside as text of 11 px.
  2. Verified: the wrapper is `role=img` with `aria-label` equal to the given label or '<N>% complete', so it is a picture with a fixed sentence, not a progressbar with a value that screen readers update; changing progress is not announced.
  3. Verified by grep: 6 `<ProgressRing` lines in the web app: timer widget (label passed), daily loop widget, today hero (label 'Focus goal'), 2 on the courses page and 1 on the course page (`size 64`, no label on the same line, so it reads '<N>% complete' with no subject).
  4. Verified: the transition is CSS and is stopped by the global reduced motion rule; the timer widget switches between `ringValue` and `value` with `motionOK()` (see `TimerWidget.tsx` line 83).
  5. Rule: the ring uses `role=progressbar` with `aria-valuenow`, so a value change is read; the visible percent text is hidden from the accessibility tree to avoid reading it twice.
  6. Rule: a ring always has a label naming what it measures ('Course progress', 'Focus goal'); the course page and the cards get one.
  7. Rule: size is at least 40 px so the 11 px percent stays readable; values below 40 are refused (proposal).
  8. Rule: at 0 percent the round stroke cap shows a dot; draw nothing at exactly 0 (proposal).
- **Data:** No stored data; stroke 5, circumference `2 * pi * ((size - 5) / 2)`; for size 48 the radius is 21.5 and the circumference is about 135.1.
- **API and events:** `ProgressRing` (exists).
- **UI:** Ring with the percent in the middle; label for assistive technology.
- **Repo placement:** apps/web/src/ui/Progress.tsx (exists)
- **Dependencies:** BRP-001
- **Acceptance:**
  - [ ] The ring for 0.5 at size 48 has a dash offset of about 67.5 (half of 135.1).
  - [ ] The ring has `role=progressbar` with `aria-valuenow` 50 and a label.
  - [ ] The course page ring has a label.
  - [ ] At 0 no arc is drawn.
  - [ ] A size of 30 is refused or raised to 40.
- **Test plan:** Tests (new): `ring_size_48_circumference_135_1` (within 0.1), `ring_half_offset_67_5`, `ring_value_1_offset_0`, `ring_value_0_offset_full`, `ring_role_progressbar_after_fix`, `ring_default_label_percent_complete`, `ring_percent_text_hidden_from_tree`, `ring_size_30_raised_to_40`, `ring_zero_draws_no_arc`, `course_page_ring_has_label`, `timer_ring_uses_value_when_motion_off` (documented existing behavior).
- **Sources:** `apps/web/src/ui/Progress.tsx` (read); call sites found by grep over `apps/web/src` and `apps/web/app` (124 `<ProgressBar` lines, 6 `<ProgressRing` lines); ranges read in `packages/core/src/inquiry/inquiry-engine.ts`, `apprenticeship/cognitive-apprenticeship-engine.ts` and `curiosity/information-gap-engine.ts` and `apps/web/src/components/dashboard/TimerWidget.tsx` (line 83, read).
- **Baseline:** `[~]` the ring, its geometry and its default name exist (verified); the progressbar role, required labels, minimum size and the zero rule are `[ ]`.
- **Arabic and RTL:** Percent text uses the chosen digits and a percent sign placed by locale; the ring starts at the top and runs clockwise in both directions (a ring is not mirrored).

### BRP-003 Direction, color and motion of progress

- **Parent / sub-features:** BRP-001, BRP-002.
- **What it does:** Visual rules that the bar and ring do not meet yet.
- **Rules and edge cases:**
  1. Verified: the bar fill is a plain block with `width` percent and no logical direction, and the container is not set to a direction, so in a right to left page the fill still starts from the container's start side (right), which is correct only because the browser flips an inline start; this was not run.
  2. Verified: the fill color is one indigo for every bar, on a neutral track; a bar for a bad metric (for example 'reductive bias') looks the same as a good one, and color is never the only signal because a number is shown beside it by most callers (unverified for all 124).
  3. Verified: the width transition of 500 ms is a CSS transition, so the global reduced motion rule shortens it to 0.01 ms.
  4. Rule: the contrast between fill and track is at least 3 to 1 (WCAG non text contrast), checked for light, dark and e-ink themes (not measured; unverified).
  5. Rule: a bar whose high value is bad uses the label 'lower is better' as text; it does not change color alone.
  6. Rule: an indeterminate state (value unknown) uses `aria-valuenow` removed and the text 'Not measured', not an empty bar that reads as 0 percent.
  7. Rule: the e-ink theme draws a bar with a hatched fill and a 2 px border instead of color tint (proposal).
  8. Rule: bars update at most once per second for screen readers (a live bar is not announced on every frame).
- **Data:** No stored data.
- **API and events:** Proposed `ProgressBar` prop `indeterminate` and `lowerIsBetter`.
- **UI:** Bar with direction following the page, an 'Not measured' state, a 'lower is better' note, a hatched e-ink style.
- **Repo placement:** apps/web/src/ui/Progress.tsx (exists)
- **Dependencies:** BRP-001, BRP-002
- **Acceptance:**
  - [ ] In a right to left page the fill grows from the right.
  - [ ] An unknown value shows 'Not measured' and has no `aria-valuenow`.
  - [ ] A lower is better bar shows the note.
  - [ ] Fill against track contrast is at least 3 to 1 in each theme.
  - [ ] Reduced motion shows no transition.
- **Test plan:** Tests (new): `rtl_fill_starts_right` (computed style in a dir rtl container), `indeterminate_no_valuenow`, `indeterminate_text_not_measured`, `lower_is_better_note_shown`, `contrast_3_to_1_light`, `contrast_3_to_1_dark`, `contrast_3_to_1_eink` (measure), `reduced_motion_no_transition` (0.01 ms), `announce_throttled_1_per_second`.
- **Sources:** `apps/web/src/ui/Progress.tsx` (read); call sites found by grep over `apps/web/src` and `apps/web/app` (124 `<ProgressBar` lines, 6 `<ProgressRing` lines); ranges read in `packages/core/src/inquiry/inquiry-engine.ts`, `apprenticeship/cognitive-apprenticeship-engine.ts` and `curiosity/information-gap-engine.ts`.
- **Baseline:** `[~]` the single color fill and the CSS transition exist (verified); direction proof, contrast values, the unknown state and e-ink style are `[ ]` and unverified.
- **Arabic and RTL:** This entry exists for right to left: the fill starts on the right and the number and sign follow the locale.
