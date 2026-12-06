# 13.272 Document direction override (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: YNP-001, YNP-002, YNP-003, YNP-004, YNP-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the YNP block: forcing left-to-right or right-to-left for one document. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### YNP-001 Override choices

- **Parent / sub-features:** Settings -> Language and region -> Text direction
- **What it does:** a document can be auto, left-to-right or right-to-left.
- **Rules and edge cases:**
  1. Auto is the default, tested.
  2. The override is per document and per device, tested.
  3. It never changes stored content, tested.
  4. A toolbar switch applies it, tested.
  5. A preview shows each, tested.
- **Data:** Local per-document choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Switch with preview.
- **Repo placement:** Settings -> Language and region; document surfaces.
- **Dependencies:** the Settings language and region options.
- **Acceptance:**
  - [ ] Override choices behavior (unit tests).
  - [ ] Override choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** The override affects text flow only, not the interface.

### YNP-002 Override scope

- **Parent / sub-features:** Settings -> Language and region -> Text direction
- **What it does:** the override applies to body text only.
- **Rules and edge cases:**
  1. Code blocks stay left to right, tested.
  2. Tables mirror their column order by choice, tested.
  3. Images are never mirrored, tested.
  4. Headings follow the override, tested.
  5. Tests cover each block, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language and region; document surfaces.
- **Dependencies:** YNP-001, the Settings language and region options.
- **Acceptance:**
  - [ ] Override scope behavior (unit tests).
  - [ ] Override scope display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Mirroring never flips images or code.

### YNP-003 Override and punctuation

- **Parent / sub-features:** Settings -> Language and region -> Text direction
- **What it does:** punctuation stays at the correct end of lines.
- **Rules and edge cases:**
  1. Terminal marks follow the base direction, tested.
  2. Parentheses pair correctly, tested.
  3. Numbers keep their order, tested.
  4. Tests cover mixed text, tested.
  5. Direction marks are not shown by default, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language and region; document surfaces.
- **Dependencies:** YNP-001, the Settings language and region options.
- **Acceptance:**
  - [ ] Override and punctuation behavior (unit tests).
  - [ ] Override and punctuation display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Platform bidi rules apply.

### YNP-004 Override memory

- **Parent / sub-features:** Settings -> Language and region -> Text direction
- **What it does:** the last override is remembered per document.
- **Rules and edge cases:**
  1. Memory is local to the device, tested.
  2. A cap evicts the oldest, tested.
  3. Clearing data clears it, tested.
  4. Shared documents remember the learner's own choice, tested.
  5. Tests cover eviction, tested.
- **Data:** Local values with cap.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Language and region; document surfaces.
- **Dependencies:** YNP-001, the Settings language and region options.
- **Acceptance:**
  - [ ] Override memory behavior (unit tests).
  - [ ] Override memory display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Direction independent.

### YNP-005 Direction override reset

- **Parent / sub-features:** Settings -> Language and region -> Text direction
- **What it does:** one action restores auto.
- **Rules and edge cases:**
  1. Reset is a labeled button, tested.
  2. It needs no confirmation, tested.
  3. Other options stay unchanged, tested.
  4. Reset is local, tested.
  5. The preview updates, tested.
- **Data:** Defaults.
- **API and events:** Local persistence; no network calls.
- **UI:** Button.
- **Repo placement:** Settings -> Language and region; document surfaces.
- **Dependencies:** YNP-001, the Settings language and region options.
- **Acceptance:**
  - [ ] Direction override reset behavior (unit tests).
  - [ ] Direction override reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
