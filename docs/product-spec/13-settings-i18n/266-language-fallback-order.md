# 13.266 Language fallback order (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: RBT-001, RBT-002, RBT-003, RBT-004, RBT-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the RBT block: which language shows when a text is missing in the chosen one. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### RBT-001 Fallback list

- **Parent / sub-features:** Settings -> Language and region -> Fallback
- **What it does:** the learner orders up to three fallback languages.
- **Rules and edge cases:**
  1. The list starts with the interface language, tested.
  2. Up to three languages in order, tested.
  3. Choices come from the supported list, tested.
  4. The list persists per device, tested.
  5. A preview shows a sample missing string, tested.
- **Data:** Per-device ordered list.
- **API and events:** Local persistence; no network calls.
- **UI:** Ordered list with preview.
- **Repo placement:** Settings -> Language and region; all surfaces.
- **Dependencies:** the Settings language and region options.
- **Acceptance:**
  - [ ] Fallback list behavior (unit tests).
  - [ ] Fallback list display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction of each text follows its own language.

### RBT-002 Missing text marker

- **Parent / sub-features:** Settings -> Language and region -> Fallback
- **What it does:** a fallback text can carry a small marker.
- **Rules and edge cases:**
  1. Off by default, tested.
  2. On shows a short text marker, tested.
  3. The marker has a readable name, tested.
  4. The marker never changes layout, tested.
  5. Tests cover each, tested.
- **Data:** Per-device toggle.
- **API and events:** Local persistence; no network calls.
- **UI:** Toggle.
- **Repo placement:** Settings -> Language and region; all surfaces.
- **Dependencies:** RBT-001, the Settings language and region options.
- **Acceptance:**
  - [ ] Missing text marker behavior (unit tests).
  - [ ] Missing text marker display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Marker sits at the end in the text's direction.

### RBT-003 Fallback in exams

- **Parent / sub-features:** Settings -> Language and region -> Fallback
- **What it does:** exam content is never replaced by fallback silently.
- **Rules and edge cases:**
  1. Exam text shows in the language the author wrote, tested.
  2. Missing translations show the default text with a notice, tested.
  3. No automatic translation, tested.
  4. The teacher sees which questions lack a language, tested.
  5. Tests cover each, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Notice.
- **Repo placement:** Settings -> Language and region; all surfaces.
- **Dependencies:** RBT-001, the Settings language and region options.
- **Acceptance:**
  - [ ] Fallback in exams behavior (unit tests).
  - [ ] Fallback in exams display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Notice localizes.

### RBT-004 Fallback for dates and numbers

- **Parent / sub-features:** Settings -> Language and region -> Fallback
- **What it does:** formats follow the chosen region, not the fallback.
- **Rules and edge cases:**
  1. Formats use the region setting, tested.
  2. Fallback language never changes digits, tested.
  3. The rule is in help text, tested.
  4. Tests cover each, tested.
  5. Mixed output is avoided, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** Help text.
- **Repo placement:** Settings -> Language and region; all surfaces.
- **Dependencies:** RBT-001, the Settings language and region options.
- **Acceptance:**
  - [ ] Fallback for dates and numbers behavior (unit tests).
  - [ ] Fallback for dates and numbers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Help text localizes.

### RBT-005 Fallback reset

- **Parent / sub-features:** Settings -> Language and region -> Fallback
- **What it does:** one action restores defaults.
- **Rules and edge cases:**
  1. Reset is a labeled button, tested.
  2. It needs no confirmation, tested.
  3. Other options stay unchanged, tested.
  4. Reset is local, tested.
  5. The preview updates, tested.
- **Data:** Defaults.
- **API and events:** Local persistence; no network calls.
- **UI:** Button.
- **Repo placement:** Settings -> Language and region; all surfaces.
- **Dependencies:** RBT-001, the Settings language and region options.
- **Acceptance:**
  - [ ] Fallback reset behavior (unit tests).
  - [ ] Fallback reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
