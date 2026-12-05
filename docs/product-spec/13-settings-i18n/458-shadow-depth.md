# 13.458 Shadow depth (detailed entries)

Header: repo checked at commit d204e39. Template: `../00-entry-template.md`. Entry ids: VRM-001+.

This file details the VRM block: how strong shadows look under raised surfaces. Every entry follows the entry template.

### VRM-001 Style choices

- **Parent / sub-features:** Settings -> Appearance -> Shadow depth
- **What it does:** shadows are none, soft or strong.
- **Rules and edge cases:**
  1. Soft is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Appearance; shadows.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [ ] Style choices behavior (unit tests).
  - [ ] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layout follows the reading direction.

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
- **Dependencies:** VRM-001, the Settings interface options.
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
- **Dependencies:** VRM-001, the Settings interface options.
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
- **Dependencies:** VRM-001, the Settings interface options.
- **Acceptance:**
  - [ ] Themes behavior (unit tests).
  - [ ] Themes display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Shadow direction follows the reading direction [unverified].

### VRM-005 Reset

- **Parent / sub-features:** Settings -> Appearance -> Shadow depth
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
- **Repo placement:** Settings -> Appearance; shadows.
- **Dependencies:** VRM-001, the Settings interface options.
- **Acceptance:**
  - [ ] Reset behavior (unit tests).
  - [ ] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Label localizes.
