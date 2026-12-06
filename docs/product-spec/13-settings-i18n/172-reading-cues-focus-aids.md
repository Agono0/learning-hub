# 13.172 Reading cues and focus aids (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: CUE-001, CUE-002, CUE-003, CUE-004, CUE-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the CUE block: reading aids (line focus, reading ruler, letter-spaced reading mode) as opt-in accessibility-friendly display modes. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### CUE-001 Line focus mode

- **Parent / sub-features:** Parent surface: Settings -> Accessibility -> Reading.
- **What it does:** line focus dims everything except the current line or paragraph; the learner chooses the focus unit and dim level.
- **Rules and edge cases:**
  1. Units: line, sentence, paragraph; default paragraph.
  2. Dim level offers three stops, previewed live.
  3. Focus follows reading position by tap or keyboard; auto-follow during continuous scroll is a separate toggle, default off.
  4. The mode persists per device and toggles from the reading surface toolbar, not only settings.
  5. The mode never alters content or layout metrics, only rendering, stated.
- **Data:** Per-device focus flags.
- **API and events:** Rendering layer.
- **UI:** Focus mode controls.
- **Repo placement:** Settings -> Accessibility -> Reading; reading surfaces.
- **Dependencies:** ACC-001, TYP-001.
- **Acceptance:**
  - [ ] Toolbar toggle (UI test).
  - [ ] Render-only scope (code review check).
- **Test plan:** UI; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Works with RTL text; dim boundaries follow logical order.

### CUE-002 Reading ruler

- **Parent / sub-features:** Parent surface: Settings -> Accessibility -> Reading.
- **What it does:** the reading ruler renders a movable guide line across the text column; the learner chooses its style and whether it tracks touch.
- **Rules and edge cases:**
  1. Styles: line, band, or gradient band; default band.
  2. Touch tracking follows the finger with a documented offset so text stays visible above the finger.
  3. The ruler renders over any reading surface without changing scroll behavior.
  4. The choice persists per device.
  5. The ruler contrasts against both themes (design-tokens validation).
- **Data:** Per-device ruler flags.
- **API and events:** Rendering layer.
- **UI:** Ruler controls.
- **Repo placement:** Settings -> Accessibility -> Reading; reading surfaces.
- **Dependencies:** CUE-001, PLT-002.
- **Acceptance:**
  - [ ] Tracking offset (UI test).
  - [ ] Contrast validation (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Ruler direction-neutral; works in both directions.

### CUE-003 Letter-spaced reading mode

- **Parent / sub-features:** Parent surface: Settings -> Accessibility -> Reading.
- **What it does:** an optional reading mode increases letter and word spacing within documented bounds for readability; it composes with type size settings.
- **Rules and edge cases:**
  1. Spacing stops are documented (three levels); extreme values are not offered, stated.
  2. The mode composes with TYP sizes; combined rendering validates line fit without clipping, tested at maximum.
  3. Arabic rendering keeps letter joining correct: spacing applies between words and between letters only where the script allows without breaking shaping, tested, documented.
  4. The mode persists per device.
  5. The docs state this mode is a comfort aid, not a dyslexia treatment claim.
- **Data:** Per-device spacing flag.
- **API and events:** Rendering pipeline.
- **UI:** Spacing chooser.
- **Repo placement:** Settings -> Accessibility -> Reading.
- **Dependencies:** CUE-001, TYP-002, TYP-004.
- **Acceptance:**
  - [ ] Arabic shaping correctness (visual check with fixtures).
  - [ ] No clipping at maximum (UI test).
- **Test plan:** Visual; UI.
- **Sources:** Our design; Arabic typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic-safe spacing rules are the core of this entry.

### CUE-004 Reading aids in study surfaces

- **Parent / sub-features:** Parent surface: Settings -> Accessibility -> Reading.
- **What it does:** reading aids apply to study surfaces (card fronts, notes) but never to exam attempts unless the exam's accommodations allow them.
- **Rules and edge cases:**
  1. The exam-context rule states in the reading settings and in exam accommodations (ARE-656).
  2. Practice surfaces apply aids freely; graded attempts apply them only per approved accommodation, enforced.
  3. The learner sees the exam-context state on the reading settings surface.
  4. Aid states never transmit to teachers or workspaces (local rendering only), stated.
  5. The rule holds on all platforms (DEV-005).
- **Data:** None beyond aid flags.
- **API and events:** Rendering layer.
- **UI:** Settings copy; surface behavior.
- **Repo placement:** Settings -> Accessibility -> Reading; exam player.
- **Dependencies:** ARE-656, CUE-001, DEV-005.
- **Acceptance:**
  - [ ] Exam gating (unit test).
  - [ ] Local-only (code review check).
- **Test plan:** Unit; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### CUE-005 Reading aid presets

- **Parent / sub-features:** Parent surface: Settings -> Accessibility -> Reading.
- **What it does:** the learner saves aid combinations as named presets (for example, evening reading) and switches between them.
- **Rules and edge cases:**
  1. Presets capture line focus, ruler and spacing choices; they store as references, updating with setting changes (SCN-001 pattern).
  2. Presets list on the reading toolbar for quick switch.
  3. Presets persist per device with a sync opt-in.
  4. Preset names are learner-authored, any language.
  5. Deleting a preset never changes the current live settings, stated.
- **Data:** Preset rows.
- **API and events:** Local persistence; sync envelope when enabled.
- **UI:** Preset manager.
- **Repo placement:** Settings -> Accessibility -> Reading; reading surfaces.
- **Dependencies:** CUE-001, SCN-001, SYN-001.
- **Acceptance:**
  - [ ] Reference behavior (code review check).
  - [ ] Delete safety (unit test).
- **Test plan:** Code review; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Preset names accept Arabic.
