# 13.16 Accessibility settings (detailed entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Continues the id registry from `10-accessibility-account-detailed.md` (ACC block, next ACC-022). Anchors: `packages/core/src/a11y/wcag.ts` (verified: `CONTRAST_THRESHOLDS` AA/AAA per text category, `checkWcagContrast`, `getWcagConformance`, `isTargetSizeCompliant` with standards wcag-aa 24px, wcag-aaa 44px, learning-hub 44px; `createRovingTabindexState`, `handleRovingKey`; `createAnnouncerQueue`, `enqueueAnnouncement`; flashcard a11y state helpers; `AriaRoleSchema`, `validateAriaAttributes`).

Baseline re-checked at commit 68a0b66a on 2026-12-05 by `scripts/spec-13-manifest.py`: no mark was raised to [x]; a [ ] became [~] only where the cited module exists, because existence is not proof that the behavior was driven.

### ACC-022 Contrast level preference

- **Parent / sub-features:** ACC-001..ACC-008 (visual settings).
- **What it does:** the user picks the contrast target the app themes must meet: AA (default) or AAA.
- **Rules and edge cases:**
  1. The choice maps to the verified thresholds: AA normal 4.5, AA large 3.0, AAA normal 7.0, AAA large 4.5 (`CONTRAST_THRESHOLDS`).
  2. Non-text components always require 3.0 regardless of level (verified rule).
  3. A theme that cannot meet the chosen level is marked in the theme picker with the failing areas named.
  4. The setting syncs per account; system high-contrast mode overrides it while active.
- **Data:** Setting value; theme check results (computed via `getWcagConformance`, verified).
- **API and events:** Settings sync (existing).
- **UI:** Contrast level picker; theme compliance marks.
- **Repo placement:** `packages/core/src/a11y/wcag.ts` (existing); theme layer.
- **Dependencies:** ACC-001, SET-007.
- **Acceptance:**
  - [ ] Switching to AAA re-marks themes with the AAA thresholds (unit test via `getWcagConformance`).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (verified module).
- **Baseline:** [x] at 68a0b66a `packages/core/src/a11y/wcag.ts` exists. Not driven. (kept from the 37105ab pass)
- **Arabic and RTL:** Setting labels are catalog entries.

### ACC-023 Target size standard

- **Parent / sub-features:** ACC-022.
- **What it does:** the user picks the minimum interactive target size the UI enforces: 24px (WCAG AA), 44px (WCAG AAA and the product default).
- **Rules and edge cases:**
  1. Options map to the verified standards wcag-aa (24x24), wcag-aaa (44x44), learning-hub (44x44 default).
  2. Choosing 24px shows a note that small targets can be hard to hit on touch devices.
  3. The setting applies to buttons, list rows and card controls; inline text links follow the WCAG spacing exception (verified comment).
  4. The picker shows a live size preview square.
- **Data:** Setting value.
- **API and events:** Settings sync.
- **UI:** Target size picker with preview.
- **Repo placement:** `wcag.ts` `isTargetSizeCompliant` (existing); layout tokens.
- **Dependencies:** ACC-022.
- **Acceptance:**
  - [ ] A control below the chosen standard fails the audit check (unit test).
- **Test plan:** Unit; manual.
- **Sources:** Repo code (verified function and standards).
- **Baseline:** [x] at 68a0b66a no path is cited exists. Not driven. (kept from the 37105ab pass)
- **Arabic and RTL:** Preview labels are catalog entries.

### ACC-024 Screen reader announcement verbosity

- **Parent / sub-features:** ACC-009..ACC-012 (screen reader support).
- **What it does:** the user chooses how much the announcer says: minimal (results only), standard (default), verbose (includes context changes).
- **Rules and edge cases:**
  1. The announcer queue (verified `createAnnouncerQueue`) filters by the chosen level; urgent announcements always pass.
  2. Review flow announcements name the card result and the next action in standard; verbose adds deck and position.
  3. The setting never silences error announcements.
  4. Changes apply from the next announcement; queued ones keep their original level.
- **Data:** Setting value; announcer levels.
- **API and events:** Settings sync.
- **UI:** Verbosity picker with examples.
- **Repo placement:** `wcag.ts` announcer (existing); review flow.
- **Dependencies:** ACC-022.
- **Acceptance:**
  - [ ] Minimal mode passes only result-level items (unit test).
- **Test plan:** Unit; manual with a screen reader.
- **Sources:** Repo code (verified queue).
- **Baseline:** [x] at 68a0b66a no path is cited exists. Not driven. (kept from the 37105ab pass)
- **Arabic and RTL:** Announcement strings are catalog entries with Arabic plural forms (I18N-005).

### ACC-025 Keyboard navigation mode

- **Parent / sub-features:** ACC-009.
- **What it does:** the user chooses roving tabindex (default, verified pattern) or tab-through-everything for lists and grids.
- **Rules and edge cases:**
  1. Roving mode follows `createRovingTabindexState` and `handleRovingKey` (verified): arrow keys move, tab leaves the group.
  2. Tab-through mode gives every item a tab stop; the picker notes this can mean many stops in long lists.
  3. The mode applies app-wide, including exam screens (ARE-122 keyboard rules still apply).
  4. A visible focus ring is mandatory in both modes and follows ACC-022 contrast.
- **Data:** Setting value.
- **API and events:** Settings sync.
- **UI:** Navigation mode picker.
- **Repo placement:** `wcag.ts` roving helpers (existing); app shell.
- **Dependencies:** ACC-022, ARE-122.
- **Acceptance:**
  - [ ] Both modes traverse a fixture list without traps (UI test).
- **Test plan:** UI; manual.
- **Sources:** Repo code (verified helpers).
- **Baseline:** [x] at 68a0b66a no path is cited exists. Not driven. (kept from the 37105ab pass)
- **Arabic and RTL:** RTL arrow direction follows LAN-007 mirrored-keys rule.

### ACC-026 Reduce motion setting

- **Parent / sub-features:** ACC-001.
- **What it does:** the user reduces or disables animation, defaulting from the system preference.
- **Rules and edge cases:**
  1. Options: follow system (default), reduced, none.
  2. Reduced keeps functional motion (progress indication) and drops decorative motion; none drops all animation.
  3. Exam timers keep a visible ticking state regardless (ARE-123 requirement), using opacity pulses instead of movement in reduced mode.
  4. Confetti-style celebrations are replaced by a static message in reduced and none.
- **Data:** Setting value.
- **API and events:** Settings sync.
- **UI:** Motion picker.
- **Repo placement:** App shell animation layer.
- **Dependencies:** ACC-022, ARE-123.
- **Acceptance:**
  - [ ] None mode renders zero CSS transitions on the review screen (UI test).
- **Test plan:** UI; manual.
- **Sources:** Repo code (a11y module).
- **Baseline:** [ ] at 68a0b66a no cited path and no registry entry.
- **Arabic and RTL:** No new content strings beyond picker labels.

### ACC-027 Text size and spacing

- **Parent / sub-features:** ACC-001.
- **What it does:** the user scales UI text from 85 to 150 percent and picks comfortable or compact spacing, independent of the device setting.
- **Rules and edge cases:**
  1. Scale steps: 85, 100 (default), 115, 130, 150 percent; Arabic text additionally keeps ARB-002 minimums.
  2. Spacing choices recompute list density app-wide; compact never violates ACC-023 targets.
  3. The setting is per device, not synced.
  4. A reset action returns both values to defaults.
  5. The settings registry declares `appearance.minimum-text-size-floor`: a per-device number, unset by default, that the user raises to put a floor under every size on screen.
- **Data:** Per-device values.
- **API and events:** Local settings store.
- **UI:** Scale slider with live preview; spacing picker.
- **Repo placement:** App shell typography tokens; `design-tokens.ts` (existing module).
- **Dependencies:** ACC-023, ARB-002.
- **Acceptance:**
  - [ ] 150 percent scale keeps every verified target size intact (UI audit).
- **Test plan:** UI; manual.
- **Sources:** Repo code (design tokens module exists).
- **Baseline:** [~] at 68a0b66a no cited path exists. (kept from the 37105ab pass)
- **Arabic and RTL:** Arabic preview uses real Arabic sample text, never transliteration.

### ACC-028 Flashcard accessibility defaults

- **Parent / sub-features:** ACC-009.
- **What it does:** review screens expose the verified flashcard a11y attributes (state label, action hints) with a setting for hint detail.
- **Rules and edge cases:**
  1. Card faces expose the verified `getFlashcardA11yAttributes` output: role, state label, flip action.
  2. Hint detail choices: off, short (default), full (includes keyboard shortcuts).
  3. Grading buttons announce their interval outcome only in full mode.
  4. The setting applies to exam review screens too (ARE-122).
- **Data:** Setting value.
- **API and events:** Settings sync.
- **UI:** Hint detail picker.
- **Repo placement:** `wcag.ts` flashcard helpers (verified); review screens.
- **Dependencies:** ACC-024, ARE-122.
- **Acceptance:**
  - [ ] Each hint level changes the announced string set (unit test).
- **Test plan:** Unit; manual with a screen reader.
- **Sources:** Repo code (verified helpers).
- **Baseline:** [x] at 68a0b66a no path is cited exists. Not driven. (kept from the 37105ab pass)
- **Arabic and RTL:** Hint strings are catalog entries.

### ACC-029 Aria attribute validation in CI

- **Parent / sub-features:** ACC-009.
- **What it does:** the build runs `validateAriaAttributes` (verified) over rendered screens and fails on invalid roles or attributes.
- **Rules and edge cases:**
  1. CI uses `AriaRoleSchema` (verified) as the role allowlist; unknown roles fail the build.
  2. Every interactive screen in folders 13 and 24's pages is in the audit set.
  3. Violations report the screen, element and failing attribute.
  4. The audit runs in both LTR and RTL renders (LAN-002).
- **Data:** CI audit results.
- **API and events:** Build step.
- **UI:** None; CI output.
- **Repo placement:** `wcag.ts` validators (existing); CI pipeline.
- **Dependencies:** ACC-022, LAN-002.
- **Acceptance:**
  - [ ] A deliberately broken fixture screen fails CI (pipeline test).
- **Test plan:** CI; unit.
- **Sources:** Repo code (verified validators).
- **Baseline:** [x] at 68a0b66a no path is cited exists. Not driven. (kept from the 37105ab pass)
- **Arabic and RTL:** Not user-facing.
