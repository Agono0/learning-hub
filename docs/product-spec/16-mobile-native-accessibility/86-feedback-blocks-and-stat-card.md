# 16.86 Feedback blocks and StatCard

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover `EmptyState`, `Callout`, `Skeleton`, `Badge` and `StatCard`, read from `apps/web/src/ui/Feedback.tsx` and `apps/web/src/ui/StatCard.tsx`. No dedicated test file was found by file name. Contrast values were not checked.

### FBK-001 EmptyState, Callout and Skeleton

- **Parent / sub-features:** FBK-000 feedback blocks. Children FBK-002, FBK-003.
- **What it does:** Three small blocks for nothing here, inline message and loading. Their real behavior sets what screens can rely on.
- **Rules and edge cases:**
  1. Verified `EmptyState({icon, title, children, action})`: a dashed bordered block with a centered icon, a medium weight title, a body capped at max width `sm` and an optional action; rounded 20 px; vertical padding 48 px. It has no heading element and no role, so the title is plain text for a screen reader.
  2. Verified `Callout({tone, title, children})`: role is `alert` only for tone `danger`, otherwise `status`; the tone colors come from the Badge palette; radius 16 px. Gap: `status` and `alert` live regions that mount with their text are announced inconsistently; the message should be rendered into an already mounted region (see the announcer entries) (proposal).
  3. Verified `Skeleton({className})`: `aria-hidden`, `animate-pulse`, 12 px radius; it has no accessible text, so a loading screen made only of skeletons says nothing to a screen reader. Built: `LoadingStatus({label})` renders a visually hidden `role='status'` line beside the blocks, and the two panels that used to load silently now use it (the plan builder says 'Building the plan…', the pace card says 'Loading your pace…'). The remaining panels that show skeletons were not swept: 95 files render a `Skeleton`, several already carry their own `aria-busy` line, and each needs its own wording.
  4. Verified: the file has no reduced motion guard of its own, but `apps/web/app/globals.css` sets animation duration to 0.01 ms with one iteration under `prefers-reduced-motion: reduce`, which also stops the pulse; the `theme-e-ink` class has its own kill switch (named in `apps/web/src/lib/motion.tsx`).
  5. Rule: an EmptyState always passes one action unless the screen is read only; the component does not enforce it (the doc comment says it should).
  6. Rule: a Callout with tone neutral, accent, success, warning or cyan uses `status`; messages shown for more than 10 seconds need a dismiss unless they describe a blocking condition (proposal).
  7. Rule: nothing in these blocks encodes meaning by color alone; the title text carries it.
- **Data:** Props as listed; no stored data.
- **API and events:** No API; role attributes as listed.
- **UI:** EmptyState with icon, title, body, action; Callout in 7 tones; Skeleton block; hidden loading status text beside skeletons.
- **Repo placement:** apps/web/src/ui/Feedback.tsx (exists)
- **Dependencies:** FBK-002
- **Acceptance:**
  - [ ] A danger Callout has role alert.
  - [ ] A success Callout has role status.
  - [x] Skeletons are hidden from assistive tech and a Loading status exists on the screen (on the two screens verified silent; the sweep across the other skeleton screens is still open).
  - [ ] The Skeleton pulse stops under reduced motion.
  - [ ] An EmptyState on an editable screen has an action.
- **Test plan:** Tests (built, `apps/web/tests/loading-status.test.ts`, 7: the status region, its own words, its hidden styling, the skeleton staying hidden, and the two panels that now announce). Still open, and originally planned in `apps/web/tests/feedback.test.tsx`: `callout_danger_role_alert`, `callout_success_role_status`, `callout_title_optional`, `skeleton_aria_hidden`, `skeleton_screen_has_loading_status`, `skeleton_no_pulse_reduced_motion` (computed style under the media query), `emptystate_action_rendered`, `emptystate_no_icon_ok`, `emptystate_body_max_width`.
- **Sources:** `apps/web/src/ui/Feedback.tsx` (read).
- **Baseline:** `[x]` the three blocks exist (verified); the loading text rule is built as `LoadingStatus` and applied where it was verified missing (`apps/web/tests/loading-status.test.ts`, 7 cases); the rest of the sweep is `[ ]`. The reduced motion check is answered by `apps/web/app/globals.css`, whose `prefers-reduced-motion: reduce` block sets `animation-duration` and `transition-duration` to 0.01 ms for every element, so the Skeleton pulse and every bar transition already stop; a per-component guard would duplicate it.
- **Arabic and RTL:** Blocks use logical padding and center text, so they mirror correctly.

### FBK-002 Badge tones and dot

- **Parent / sub-features:** FBK-001.
- **What it does:** The small status pill and what each tone means.
- **Rules and edge cases:**
  1. Verified `Badge({tone, dot, pulse, icon, children})` with 7 tones: neutral, accent, success, warning, danger, violet, cyan; default neutral; dot off; shape is a full round pill, 12 px text, medium weight, gap 6 px.
  2. Verified: `accent` and `violet` use the same classes (indigo text on indigo tint) and the same dot color, so the two names are not visually different; rule: keep both names but document violet as an alias, and do not use it to mean something different from accent.
  3. Verified: the dot is 6 px and `pulse` adds the `animate-glow-pulse` class; the pulse is decoration only and carries no status text.
  4. Rule: a status must be readable without the dot or the color: the child text states it ('Due', 'Done', 'Overdue'); a Badge with only an icon needs an accessible name.
  5. Rule: tone map for the product: success is done or healthy, warning is attention needed, danger is failure or overdue, cyan is information, accent is the current or selected item, neutral is everything else.
  6. Rule: pulse is allowed on at most 1 Badge per screen and never when motion is reduced (proposal).
  7. Rule: text contrast of each tone on its tint meets 4.5 to 1 in light, dark and e-ink; the repo uses semantic text tokens for success, warning, danger and info; the contrast values themselves are unverified.
- **Data:** Props as listed.
- **API and events:** No API; optional `data-testid` passes through (verified).
- **UI:** Pill with optional dot and icon; 7 tones.
- **Repo placement:** apps/web/src/ui/Feedback.tsx (exists)
- **Dependencies:** FBK-001
- **Acceptance:**
  - [ ] Each of the 7 tones renders its classes.
  - [ ] Violet matches accent.
  - [ ] Pulse never shows with reduced motion.
  - [ ] An icon only Badge has an accessible name.
  - [ ] A status is understandable in grayscale.
- **Test plan:** Tests (new): `seven_tones_render`, `default_tone_neutral`, `violet_equals_accent_classes`, `dot_is_6px`, `pulse_class_only_when_set`, `pulse_off_reduced_motion`, `testid_passthrough`, `icon_only_requires_name` (lint style check), `grayscale_snapshot_readable`.
- **Sources:** `apps/web/src/ui/Feedback.tsx` (read).
- **Baseline:** `[x]` the Badge with 7 tones, dot and pulse exists (verified); the alias note, the one-pulse-per-screen limit and the contrast check are `[ ]`. The pulse under reduced motion is covered by the global `prefers-reduced-motion` rule in `apps/web/app/globals.css`, not by the Badge.
- **Arabic and RTL:** The dot sits on the start side of the text in both directions (gap, not margin).

### FBK-003 StatCard

- **Parent / sub-features:** FBK-001.
- **What it does:** The metric tile used on dashboards: label, value, trend, progress and hint.
- **Rules and edge cases:**
  1. Verified props: `label`, `value`, optional `icon`, `trend {value, direction 'up'|'down'|'neutral', label}`, `badge`, `progress {value, max (default 1), label}`, `hint`, `variant 'glass'|'elevated'|'standard'` (default glass), `accent` indigo, emerald, amber, rose or neutral (default indigo), `onClick`.
  2. Verified (before this slice): the percentage was `round(value / max * 100)` clamped to 0 to 100; with `max` 0 the division gave Infinity and the clamp showed 100, a wrong bar. Built: `progressPercent(value, max)` returns 0 when the max is 0, negative, infinite or not a number, treats a non-finite value as 0, and keeps the 0 to 100 clamp; a missing max still means 1, so a fraction is read as a fraction.
  3. Verified (before this slice): the bar was a plain div with no `role='progressbar'`, no `aria-valuenow` and no name; the percentage text shows only when a progress label is given. Built: the track carries `role='progressbar'`, `aria-valuemin` 0, `aria-valuemax` 100, `aria-valuenow`, `aria-valuetext` as the percent, and an `aria-label` taken from the progress label, then a string tile label, then 'Progress'.
  4. Verified: a tile with `onClick` renders as a real button (type button) with a hover lift of 2 px; without it a div. Rule: the lift is removed under reduced motion; the focus ring must show.
  5. Verified gap (before this slice): the trend color treated 'up' as good (green) and 'down' as bad (red) with no way to say a falling number is good (overdue count). Built: `trend.goodDirection` defaults to 'up' and decides the tint, so a falling overdue count shows green and a rise shows red when falling is the win. The arrow still shows the direction of change, and an `sr-only` phrase ('moving the right way', 'moving the wrong way', 'no change') states what the tint means, so the meaning is not carried by color alone.
  6. Verified gap: when both `badge` and `trend` are given they sit in the same row and can crowd a narrow tile; rule: show at most one of them under 160 px width.
  7. Verified (before this slice): value text is 24 px bold with tabular numbers; `text-left` and the trend label margin `ml-0.5` were physical, so in Arabic the card text aligned left and the gap sat on the wrong side. Built: `text-start` and `ms-0.5`.
  8. Rule: the bar width change animates 500 ms; under reduced motion it jumps.
- **Data:** Props as listed; no stored data.
- **API and events:** No API.
- **UI:** Tile with header row (icon, label, badge or trend), large value, optional bar with label and percent, hint line.
- **Repo placement:** apps/web/src/ui/StatCard.tsx (exists)
- **Dependencies:** FBK-001, FBK-002
- **Acceptance:**
  - [x] Value 3 of max 4 shows 75 percent.
  - [x] Max 0 shows 0 percent, not 100.
  - [x] The bar exposes progressbar semantics with a value.
  - [x] A falling overdue count can show green.
  - [x] Arabic alignment starts on the right.
  - [ ] Under 160 px only one of badge and trend shows.
- **Test plan:** Tests (built, `apps/web/tests/stat-card.test.ts`, 17): `progress_3_of_4_is_75`, `progress_max_0_shows_0`, `progress_over_max_clamped_100`, `progress_negative_clamped_0`, `progress_non_finite_guarded`, `progressbar_role_and_valuenow`, `progressbar_name_from_label_then_tile`, `no_bar_without_progress`, `trend_up_good_by_default`, `trend_down_good_direction_green`, `trend_rise_red_when_falling_is_good`, `trend_meaning_in_text`, `trend_neutral_no_change`, `rtl_uses_start_alignment`, `trend_label_uses_ms`, `onclick_renders_button_type_button`, `no_onclick_renders_div`. Still open: `badge_and_trend_narrow_one_only`.
- **Sources:** `apps/web/src/ui/StatCard.tsx` (read) and `apps/web/src/ui/Feedback.tsx` (read).
- **Baseline:** `[x]` the tile, 3 variants, 5 accents, trend, progress and button semantics exist (verified), and the zero max guard, the progressbar role, the good direction and the logical alignment are built (verified by running `apps/web/tests/stat-card.test.ts`, 17 cases). Still `[ ]`: the narrow-tile rule that shows at most one of badge and trend under 160 px, which needs a container query and has no call site that narrow today.
- **Arabic and RTL:** Digits follow the chosen set (tabular numbers keep widths); the tile mirrors with logical alignment.
