# 16.86 Feedback blocks and StatCard

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover `EmptyState`, `Callout`, `Skeleton`, `Badge` and `StatCard`, read from `apps/web/src/ui/Feedback.tsx` and `apps/web/src/ui/StatCard.tsx`. No dedicated test file was found by file name. Contrast values and global reduced motion CSS were not checked.

### FBK-001 EmptyState, Callout and Skeleton
- **Parent / sub-features:** FBK-000 feedback blocks. Children FBK-002, FBK-003.
- **What it does:** Three small blocks for nothing here, inline message and loading. Their real behavior sets what screens can rely on.
- **Rules and edge cases:**
  1. Verified `EmptyState({icon, title, children, action})`: a dashed bordered block with a centered icon, a medium weight title, a body capped at max width `sm` and an optional action; rounded 20 px; vertical padding 48 px. It has no heading element and no role, so the title is plain text for a screen reader.
  2. Verified `Callout({tone, title, children})`: role is `alert` only for tone `danger`, otherwise `status`; the tone colors come from the Badge palette; radius 16 px. Gap: `status` and `alert` live regions that mount with their text are announced inconsistently; the message should be rendered into an already mounted region (see the announcer entries) (proposal).
  3. Verified `Skeleton({className})`: `aria-hidden`, `animate-pulse`, 12 px radius; it has no accessible text, so a loading screen made only of skeletons says nothing to a screen reader. Rule: a screen that shows skeletons also renders a visually hidden 'Loading' status line.
  4. Verified: the pulse animation has no reduced motion guard in this file (the guard may exist in global CSS; unverified).
  5. Rule: an EmptyState always passes one action unless the screen is read only; the component does not enforce it (the doc comment says it should).
  6. Rule: a Callout with tone neutral, accent, success, warning or cyan uses `status`; messages shown for more than 10 seconds need a dismiss unless they describe a blocking condition (proposal).
  7. Rule: nothing in these blocks encodes meaning by color alone; the title text carries it.
- **Data:** Props as listed; no stored data.
- **API and events:** No API; role attributes as listed.
- **UI:** EmptyState with icon, title, body, action; Callout in 7 tones; Skeleton block; hidden loading status text beside skeletons.
- **Repo placement:** `packages/core/src/apps/web/src/ui/Feedback.tsx (exists).ts` (new), tests `packages/core/tests/Feedback.tsx (exists).test.ts` (new)
- **Dependencies:** FBK-002
- **Acceptance:**
  - [ ] A danger Callout has role alert.
  - [ ] A success Callout has role status.
  - [ ] Skeletons are hidden from assistive tech and a Loading status exists on the screen.
  - [ ] The Skeleton pulse stops under reduced motion.
  - [ ] An EmptyState on an editable screen has an action.
- **Test plan:** Tests (new, `apps/web/tests/feedback.test.tsx`; none exists by file name): `callout_danger_role_alert`, `callout_success_role_status`, `callout_title_optional`, `skeleton_aria_hidden`, `skeleton_screen_has_loading_status`, `skeleton_no_pulse_reduced_motion` (computed style under the media query), `emptystate_action_rendered`, `emptystate_no_icon_ok`, `emptystate_body_max_width`.
- **Sources:** `apps/web/src/ui/Feedback.tsx` (read).
- **Baseline:** `[x]` the three blocks exist (verified); the loading text rule, reduced motion check and a test file are `[ ]`.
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
- **Repo placement:** `packages/core/src/apps/web/src/ui/Feedback.tsx (exists).ts` (new), tests `packages/core/tests/Feedback.tsx (exists).test.ts` (new)
- **Dependencies:** FBK-001
- **Acceptance:**
  - [ ] Each of the 7 tones renders its classes.
  - [ ] Violet matches accent.
  - [ ] Pulse never shows with reduced motion.
  - [ ] An icon only Badge has an accessible name.
  - [ ] A status is understandable in grayscale.
- **Test plan:** Tests (new): `seven_tones_render`, `default_tone_neutral`, `violet_equals_accent_classes`, `dot_is_6px`, `pulse_class_only_when_set`, `pulse_off_reduced_motion`, `testid_passthrough`, `icon_only_requires_name` (lint style check), `grayscale_snapshot_readable`.
- **Sources:** `apps/web/src/ui/Feedback.tsx` (read).
- **Baseline:** `[x]` the Badge with 7 tones, dot and pulse exists (verified); the alias note, pulse limit and contrast check are `[ ]`.
- **Arabic and RTL:** The dot sits on the start side of the text in both directions (gap, not margin).

### FBK-003 StatCard
- **Parent / sub-features:** FBK-001.
- **What it does:** The metric tile used on dashboards: label, value, trend, progress and hint.
- **Rules and edge cases:**
  1. Verified props: `label`, `value`, optional `icon`, `trend {value, direction 'up'|'down'|'neutral', label}`, `badge`, `progress {value, max (default 1), label}`, `hint`, `variant 'glass'|'elevated'|'standard'` (default glass), `accent` indigo, emerald, amber, rose or neutral (default indigo), `onClick`.
  2. Verified: the progress percentage is `round(value / max * 100)` clamped to 0 to 100; with `max` 0 the division gives Infinity and the clamp shows 100, a wrong bar (gap: guard max under 1 and show 0).
  3. Verified: the bar is a plain div with no `role='progressbar'`, no `aria-valuenow` and no name; the percentage text shows only when a progress label is given. Fix (proposal): add `role='progressbar'` with `aria-valuemin` 0, `aria-valuemax` 100, `aria-valuenow` and `aria-label` from the label.
  4. Verified: a tile with `onClick` renders as a real button (type button) with a hover lift of 2 px; without it a div. Rule: the lift is removed under reduced motion; the focus ring must show.
  5. Verified gap: the trend color treats 'up' as good (green) and 'down' as bad (red) with no way to say a falling number is good (overdue count). Fix (proposal): a `goodDirection` prop defaulting to 'up'.
  6. Verified gap: when both `badge` and `trend` are given they sit in the same row and can crowd a narrow tile; rule: show at most one of them under 160 px width.
  7. Verified: value text is 24 px bold with tabular numbers; `text-left` and the trend label margin `ml-0.5` are physical, so in Arabic the card text aligns left and the gap sits on the wrong side. Use `text-start` and `ms-0.5` (proposal).
  8. Rule: the bar width change animates 500 ms; under reduced motion it jumps.
- **Data:** Props as listed; no stored data.
- **API and events:** No API.
- **UI:** Tile with header row (icon, label, badge or trend), large value, optional bar with label and percent, hint line.
- **Repo placement:** `packages/core/src/apps/web/src/ui/StatCard.tsx (exists).ts` (new), tests `packages/core/tests/StatCard.tsx (exists).test.ts` (new)
- **Dependencies:** FBK-001, FBK-002
- **Acceptance:**
  - [ ] Value 3 of max 4 shows 75 percent.
  - [ ] Max 0 shows 0 percent, not 100.
  - [ ] The bar exposes progressbar semantics with a value.
  - [ ] A falling overdue count can show green.
  - [ ] Arabic alignment starts on the right.
  - [ ] Under 160 px only one of badge and trend shows.
- **Test plan:** Tests (new, `apps/web/tests/stat-card.test.tsx`; none exists by file name): `progress_3_of_4_is_75`, `progress_max_0_shows_0`, `progress_over_max_clamped_100`, `progress_negative_clamped_0`, `progressbar_role_and_valuenow`, `onclick_renders_button_type_button`, `no_onclick_renders_div`, `trend_down_good_direction_green`, `trend_neutral_minus_icon`, `badge_and_trend_narrow_one_only`, `rtl_uses_start_alignment`.
- **Sources:** `apps/web/src/ui/StatCard.tsx` (read) and `apps/web/src/ui/Feedback.tsx` (read).
- **Baseline:** `[x]` the tile, 3 variants, 5 accents, trend, progress and button semantics exist (verified); the zero max guard, progressbar role, good direction and logical alignment are `[ ]`; no test file for it was found by name.
- **Arabic and RTL:** Digits follow the chosen set (tabular numbers keep widths); the tile mirrors with logical alignment.
