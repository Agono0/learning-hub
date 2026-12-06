# 13.114 Walkthrough and coach-mark settings (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: WLK-001, WLK-002, WLK-003, WLK-004, WLK-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### WLK-001 Coach-mark governance

- **Parent / sub-features:** HLP-001.
- **What it does:** coach marks (contextual tips) follow one registry: each mark lists its trigger, its once-or-repeat policy and its dismiss persistence.
- **Rules and edge cases:**
  1. The registry lives in the repo; unregistered marks fail CI.
  2. Every mark is dismissible with one tap and honors its repeat policy exactly.
  3. Marks never appear during exams, sessions or media capture.
  4. The registry states the maximum marks per surface per session (default 1 `proposal`).
  5. Mark copy follows the I18N wording rules in both locales.
- **Data:** Coach-mark registry; dismiss state.
- **API and events:** Local.
- **UI:** Coach marks.
- **Repo placement:** Global.
- **Dependencies:** BDG-001, HLP-001, I18N-001.
- **Acceptance:**
  - [ ] Registry enforcement (CI test).
  - [ ] Never during exam (UI test).
- **Test plan:** CI; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Both locales ship.

### WLK-002 Tip reset and replay

- **Parent / sub-features:** WLK-001.
- **What it does:** a settings screen lists all coach marks with their seen state and per-mark replay, plus a reset-all.
- **Rules and edge cases:**
  1. Replays show the mark in context immediately where the surface is reachable, else schedule for next visit, stated.
  2. Reset-all clears every dismiss state; the confirm says what returns.
  3. The screen groups marks by surface.
  4. Seen state syncs per account; the screen says so.
  5. No mark re-enables itself after updates unless its registry entry changed materially, stated.
- **Data:** Seen-state rows.
- **API and events:** Local.
- **UI:** Tips management screen.
- **Repo placement:** Settings; help.
- **Dependencies:** HLP-001, WLK-001.
- **Acceptance:**
  - [ ] Replay in context (UI test).
  - [ ] Reset-all works (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### WLK-003 Contextual help entry points

- **Parent / sub-features:** WLK-001.
- **What it does:** help icons on complex surfaces open the exact relevant article or mark sequence, never a generic help home.
- **Rules and edge cases:**
  1. Each entry point maps to a specific article id in the registry.
  2. Missing articles fail CI; no dead help links ship.
  3. The mapping lists in the registry per surface.
  4. Help opens inline where the surface allows, preserving learner context.
  5. Entry points render in the learner's locale with fallback marking (EDT-002).
- **Data:** Help mapping registry.
- **API and events:** Local; help content.
- **UI:** Help entry points.
- **Repo placement:** Global.
- **Dependencies:** EDT-002, HLP-003, WLK-001.
- **Acceptance:**
  - [ ] No dead links (CI test).
  - [ ] Inline open (UI test).
- **Test plan:** CI; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic help content required for core surfaces.

### WLK-004 Accessibility of coach marks

- **Parent / sub-features:** WLK-001.
- **What it does:** coach marks meet the accessibility bar: screen-reader announcement, keyboard dismissal, contrast and no motion dependence.
- **Rules and edge cases:**
  1. Marks announce their text and their dismiss action to readers.
  2. Keyboard focus moves into the mark and returns to the trigger on dismiss.
  3. Marks pass the design-token contrast checks (verified assertAA).
  4. Reduced-motion users get instant marks without animation (ACC-004).
  5. Marks never cover the control they describe; placement rules list in the registry.
- **Data:** None beyond WLK-001 state.
- **API and events:** Local.
- **UI:** Coach marks.
- **Repo placement:** Global.
- **Dependencies:** ACC-001, ACC-002, ACC-004, WLK-001.
- **Acceptance:**
  - [ ] Reader announcement (manual pass).
  - [ ] Focus return (UI test).
- **Test plan:** Manual; UI.
- **Sources:** Repo code (design tokens verified); WCAG knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic announcements use locale strings.

### WLK-005 Feature-discovery digest

- **Parent / sub-features:** WLK-001.
- **What it does:** instead of drip marks, an optional monthly digest in help lists features the learner has not used, from local usage data only.
- **Rules and edge cases:**
  1. The digest is opt-in, default off, stated.
  2. Unused-feature detection runs locally; nothing reports anywhere.
  3. Each digest entry links the feature's tour (SML-003) or article.
  4. Dismissing a digest entry never returns that suggestion.
  5. The digest states it is computed on-device.
- **Data:** Digest state on device.
- **API and events:** Local.
- **UI:** Digest view.
- **Repo placement:** Settings; help.
- **Dependencies:** ANL-002, SML-003, WLK-001.
- **Acceptance:**
  - [ ] Opt-in default off (UI test).
  - [ ] Dismissal permanent (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
