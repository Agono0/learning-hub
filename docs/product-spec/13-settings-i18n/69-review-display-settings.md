# 13.69 Review display settings (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: RDS-001, RDS-002, RDS-003, RDS-004, RDS-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### RDS-001 Card face layout density

- **Parent / sub-features:** RWS-001.
- **What it does:** card faces offer comfortable and compact density; compact reduces padding and font size one step without dropping below accessibility minimums.
- **Rules and edge cases:**
  1. Compact never goes below the accessibility floor: 14px effective text (`proposal`) and 44 point targets.
  2. The choice previews live on a sample card with the learner's own content.
  3. Density applies to review, browser preview and practice consistently.
  4. The setting syncs per account.
  5. Exam question display follows its own scale setting (ARE-325) and is unaffected.
- **Data:** Density enum in settings store.
- **API and events:** Local rendering.
- **UI:** Density picker; preview.
- **Repo placement:** Settings; review.
- **Dependencies:** ACC-001, ARE-325, RWS-001.
- **Acceptance:**
  - [ ] Floor enforced at compact (unit test).
  - [ ] Preview uses real content (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (design tokens verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic line height adjusts per density without clipping diacritics.

### RDS-002 Progress display during review

- **Parent / sub-features:** RDS-001.
- **What it does:** the review header shows progress as counts, a bar, both, or neither; the session summary always shows final numbers.
- **Rules and edge cases:**
  1. Neither-mode hides all progress UI mid-session; the summary is unaffected.
  2. Counts show done and remaining; remaining uses the capped session size (RWS-001) when set.
  3. The bar animates under normal motion and is static under reduced motion (ARE-323).
  4. The choice applies immediately to an open session.
  5. The setting syncs per account.
- **Data:** Progress enum in settings store.
- **API and events:** Review module.
- **UI:** Header variants.
- **Repo placement:** Settings; review.
- **Dependencies:** ARE-323, RDS-001, RWS-001.
- **Acceptance:**
  - [ ] Neither-mode hides progress (UI test).
  - [ ] Summary unaffected (UI test).
- **Test plan:** UI.
- **Sources:** Repo code (review verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Counts localize (FMT block).

### RDS-003 Card background and texture

- **Parent / sub-features:** RDS-001.
- **What it does:** card faces use the theme surface color by default, with an optional subtle paper texture where the theme allows it.
- **Rules and edge cases:**
  1. Textures never reduce contrast below AA (verified assertAA check runs on texture-on pairs).
  2. Textures render in both light and dark themes with theme-appropriate variants.
  3. The option hides on low-end device tiers (STR-003 rules) to protect performance.
  4. The setting syncs per account.
  5. No third-party texture downloads exist; textures ship with the app.
- **Data:** Texture flag in settings store.
- **API and events:** Local rendering.
- **UI:** Texture toggle.
- **Repo placement:** Settings; review; appearance.
- **Dependencies:** RDS-001, STR-003, THM-001.
- **Acceptance:**
  - [ ] AA check runs on textured pairs (unit test).
  - [ ] Option hidden on low tiers (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (design tokens verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Texture rendering is direction-neutral.

### RDS-004 Answer reveal transition

- **Parent / sub-features:** RDS-001.
- **What it does:** the flip or reveal between question and answer has three styles: instant, fade, slide; reduced motion forces instant.
- **Rules and edge cases:**
  1. Reduced motion (ARE-323) always wins over the chosen style.
  2. The style previews in settings without starting a session.
  3. Slide direction mirrors in RTL.
  4. Transition duration is fixed per style and not configurable; consistency over tuning.
  5. The setting syncs per account.
- **Data:** Transition enum in settings store.
- **API and events:** Local rendering.
- **UI:** Style picker; preview.
- **Repo placement:** Settings; review.
- **Dependencies:** ARE-323, RDS-001.
- **Acceptance:**
  - [ ] Reduced motion forces instant (UI test).
  - [ ] Slide mirrors in RTL (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Mirroring is automatic.

### RDS-005 Due-tomorrow preview

- **Parent / sub-features:** RDS-001.
- **What it does:** the session summary optionally shows tomorrow's due count and first few cards, off by default.
- **Rules and edge cases:**
  1. The preview uses the FSRS forecast (verified forecastNext30Days) for counts.
  2. Card previews show fronts only, no answers.
  3. The toggle lives on the summary and in settings, same value.
  4. Tomorrow means the learner's local midnight (TWF block).
  5. The preview never shows on days with zero due, replaced by a plain message.
- **Data:** Preview flag in settings store.
- **API and events:** FSRS module.
- **UI:** Summary section.
- **Repo placement:** Review; settings.
- **Dependencies:** RDS-001, SET-039, TWF-001.
- **Acceptance:**
  - [ ] Count equals forecast value (unit test).
  - [ ] Fronts only in preview (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (fsrs verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
