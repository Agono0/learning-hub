# 13.458 Shadow depth (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: VRM-002, VRM-003, VRM-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the VRM block: how strong shadows look under raised surfaces. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### VRM-002 Meaning

- **Parent / sub-features:** Settings -> Appearance -> Shadow depth
- **What it does:** shadow is never the only cue.
- **Rules and edge cases:**
  1. A border or label also marks the layer, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; shadows.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Meaning behavior (unit tests).
  - [ ] Meaning display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Shadow direction follows the reading direction [unverified].

### VRM-003 Performance

- **Parent / sub-features:** Settings -> Appearance -> Shadow depth
- **What it does:** weak devices skip heavy shadows.
- **Rules and edge cases:**
  1. A flat fallback exists, tested.
  2. The note is plain text, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; shadows.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Performance behavior (unit tests).
  - [ ] Performance display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Shadow direction follows the reading direction [unverified].

### VRM-004 Themes

- **Parent / sub-features:** Settings -> Appearance -> Shadow depth
- **What it does:** both themes are tested.
- **Rules and edge cases:**
  1. Dark theme uses lighter edges, tested.
  2. Preview shows each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Appearance; shadows.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [ ] Themes behavior (unit tests).
  - [ ] Themes display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Shadow direction follows the reading direction [unverified].
