# 13.115 Ergonomics settings (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: EGN-001, EGN-002, EGN-003, EGN-004, EGN-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### EGN-001 Hand preference

- **Parent / sub-features:** ACC-001.
- **What it does:** one-handed layouts mirror primary actions for left or right hand preference on handheld layouts.
- **Rules and edge cases:**
  1. The choice mirrors action clusters, never content or reading order.
  2. The setting previews with a diagram of the changed clusters.
  3. RTL locales compose with hand preference per the documented matrix (content direction stays locale-driven).
  4. The choice applies live without restart.
  5. The setting is per device, stated.
- **Data:** Hand preference on device.
- **API and events:** Layout system.
- **UI:** Hand preference picker.
- **Repo placement:** Settings; accessibility.
- **Dependencies:** ACC-001, RTL-001, THM-001.
- **Acceptance:**
  - [ ] Live application (UI test).
  - [ ] Content direction unaffected (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** RTL composition documented and tested.

### EGN-002 Reach zones on large screens

- **Parent / sub-features:** EGN-001.
- **What it does:** on tall screens, primary study actions sit in the reachable zone; a compact-reach toggle pulls key actions lower.
- **Rules and edge cases:**
  1. The toggle affects listed surfaces (study, review, exam navigation) enumerated in the entry.
  2. The reachable zone definition (bottom third plus safe margins) states in the info text.
  3. The toggle composes with hand preference without conflicts, tested.
  4. Landscape layouts ignore the toggle, stated.
  5. The setting is per device.
- **Data:** Reach pref on device.
- **API and events:** Layout system.
- **UI:** Reach toggle.
- **Repo placement:** Settings; accessibility.
- **Dependencies:** EGN-001, FCS-001.
- **Acceptance:**
  - [ ] Surfaces listed match behavior (UI test set).
  - [ ] Landscape ignored (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### EGN-003 Tap target sizing

- **Parent / sub-features:** ACC-003.
- **What it does:** tap targets meet the platform minimums; a comfort option enlarges primary targets beyond minimum with layout reflow.
- **Rules and edge cases:**
  1. The minimums cite the platform guidelines by name.
  2. The comfort option lists which targets enlarge and by how much.
  3. Enlarged layouts pass the screenshot suite (RTL-005) in both locales.
  4. The setting never shrinks any target below minimum.
  5. The choice is per device.
- **Data:** Target size pref on device.
- **API and events:** Layout system; design tokens.
- **UI:** Target size picker.
- **Repo placement:** Settings; accessibility.
- **Dependencies:** ACC-003, RTL-005, TDS-001.
- **Acceptance:**
  - [ ] Minimums never violated (UI test sweep).
  - [ ] Reflow correct (CI screenshot test).
- **Test plan:** UI; CI.
- **Sources:** Platform guidelines; repo code (design tokens verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Both locales tested.

### EGN-004 Swipe gesture configuration

- **Parent / sub-features:** EGN-001.
- **What it does:** study swipes (answer, undo, flag) configure direction mapping and can disable per gesture.
- **Rules and edge cases:**
  1. Each gesture lists its action and its direction, remappable within stated constraints.
  2. Conflicts between mappings block with an explanation until resolved.
  3. Disabled gestures fall back to buttons, which always exist.
  4. The map shows in the keyboard/gesture list (KBD-004) alongside shortcuts.
  5. Gesture choices sync per account.
- **Data:** Gesture map in settings store.
- **API and events:** Layout system.
- **UI:** Gesture config.
- **Repo placement:** Settings; accessibility; study.
- **Dependencies:** EGN-001, FCS-001, KBD-004.
- **Acceptance:**
  - [ ] Remap applies (UI test).
  - [ ] Conflict blocking (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### EGN-005 Long-session comfort

- **Parent / sub-features:** EGN-001.
- **What it does:** optional session ergonomics: break reminders at learner-set intervals and a posture-neutral summary at session end.
- **Rules and edge cases:**
  1. Break reminders are opt-in with learner-set intervals, default off, stated.
  2. Reminders pause the session timer per FCS rules and never fire during exams.
  3. The end-of-session summary lists duration and breaks taken, factual only.
  4. The feature avoids health claims; wording reviewed (I18N block).
  5. Settings sync per account.
- **Data:** Comfort prefs.
- **API and events:** Focus timer.
- **UI:** Comfort settings; summaries.
- **Repo placement:** Settings; study; accessibility.
- **Dependencies:** FCS-001, I18N-001, RMD-001.
- **Acceptance:**
  - [ ] Opt-in default off (UI test).
  - [ ] No health claims (copy review).
- **Test plan:** UI; copy review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Both locales ship.
