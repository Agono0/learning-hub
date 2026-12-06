# 13.120 Haptic settings (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: HPT-001, HPT-002, HPT-003, HPT-004, HPT-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### HPT-001 Haptic event registry

- **Parent / sub-features:** SND-002.
- **What it does:** every haptic event (answer feedback, completion, errors) lists in a registry with its pattern class and default state.
- **Rules and edge cases:**
  1. The registry drives settings and CI; unregistered haptics fail CI.
  2. Each event toggles independently.
  3. Pattern classes (light, medium, heavy) map per platform; the matrix documents the mapping (DEV-005).
  4. The registry states haptics never fire during exams beyond navigation confirmations, matching ARE exam-quiet rules.
  5. Devices without haptics hide the settings with an explanation (HDW-001).
- **Data:** Haptic registry; per-event prefs.
- **API and events:** OS haptic APIs.
- **UI:** Haptic settings.
- **Repo placement:** Settings; accessibility; audio-adjacent.
- **Dependencies:** ACC-001, DEV-005, HDW-001, SND-002.
- **Acceptance:**
  - [ ] Registry enforcement (CI test).
  - [ ] Exam quiet honored (unit test).
- **Test plan:** CI; unit.
- **Sources:** OS documentation; our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### HPT-002 Haptic intensity

- **Parent / sub-features:** HPT-001.
- **What it does:** where the platform supports intensity control, a global intensity setting scales all patterns within safe bounds.
- **Rules and edge cases:**
  1. The setting shows a live sample button per intensity step.
  2. Platforms without intensity support show the setting as fixed with the note (DEV-005).
  3. Intensity never scales to zero; off is the per-event toggles, stated.
  4. The setting applies immediately.
  5. The choice is per device.
- **Data:** Intensity pref on device.
- **API and events:** OS haptic APIs.
- **UI:** Intensity slider.
- **Repo placement:** Settings; accessibility.
- **Dependencies:** DEV-005, HPT-001.
- **Acceptance:**
  - [ ] Immediate application (UI test where supported).
  - [ ] Fixed-state note (UI test).
- **Test plan:** UI.
- **Sources:** OS documentation.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### HPT-003 Haptics and reduced-sensory modes

- **Parent / sub-features:** HPT-001.
- **What it does:** reduced-motion (ACC-004) and a sensory-calm mode both cut haptics; the interaction matrix is documented.
- **Rules and edge cases:**
  1. The matrix shows what each mode does to each haptic event class.
  2. Sensory-calm keeps only error haptics, stated, and is one toggle.
  3. OS-level haptic disables always win; the app detects and states the OS state.
  4. The settings screen explains the layering in plain words.
  5. The matrix has per-case tests.
- **Data:** Mode prefs.
- **API and events:** OS haptic APIs.
- **UI:** Mode matrix display.
- **Repo placement:** Settings; accessibility.
- **Dependencies:** ACC-004, HPT-001, HPT-002.
- **Acceptance:**
  - [ ] Matrix behaviors pass (UI test set).
  - [ ] OS disable wins (integration test where supported).
- **Test plan:** UI; integration.
- **Sources:** OS documentation; our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### HPT-004 Haptic feedback in study flows

- **Parent / sub-features:** HPT-001.
- **What it does:** study answer feedback (correct, incorrect, reveal) uses distinct patterns; the learner previews and remaps intensities per feedback type.
- **Rules and edge cases:**
  1. The preview plays each pattern on demand from settings.
  2. Remapping offers intensity classes only, not custom patterns, stated.
  3. Correct-answer haptics never fire before the learner answers; no hint-leak exists, tested.
  4. The choices sync per account.
  5. The registry marks these events' semantics for both locales' docs.
- **Data:** Feedback haptic prefs.
- **API and events:** OS haptic APIs; study surfaces.
- **UI:** Feedback haptic settings.
- **Repo placement:** Settings; study; accessibility.
- **Dependencies:** FCS-001, HPT-001, HPT-002.
- **Acceptance:**
  - [ ] No pre-answer fire (unit test).
  - [ ] Preview works (UI test where supported).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### HPT-005 Haptics diagnostics

- **Parent / sub-features:** HPT-001.
- **What it does:** support diagnostics record haptic capability and settings, never haptic usage events.
- **Rules and edge cases:**
  1. The diagnostics bundle lists which haptic fields it includes (STG-005 pattern).
  2. No per-event haptic logging exists anywhere, stated.
  3. The capability row matches HDW-001 detection.
  4. Platform haptic API errors log to diagnostics with error codes only.
  5. The policy text lives beside the registry documentation.
- **Data:** Diagnostic fields.
- **API and events:** OS haptic APIs; diagnostics.
- **UI:** Diagnostics listing.
- **Repo placement:** Settings; advanced.
- **Dependencies:** DVO-002, HDW-001, HPT-001, STG-005.
- **Acceptance:**
  - [ ] Field list exact (unit test).
  - [ ] No usage logging (code review check).
- **Test plan:** Unit; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
