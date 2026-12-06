# 13.149 Startup behavior (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: SPN-001, SPN-002, SPN-003, SPN-004, SPN-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the SPN block: what the app does at launch (route, checks, background work) and learner-facing startup preferences. Related: window restore (WND block). Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### SPN-001 Launch route choice

- **Parent / sub-features:** Parent surface: Settings -> General -> Startup.
- **What it does:** the learner chooses the launch route: last-viewed (per WND-002), home, or a specific surface (review queue, a board, the pinboard).
- **Rules and edge cases:**
  1. The specific-surface choice lists only safe routes (WND-002 list), documented.
  2. Deep links and notifications override the launch route for that launch, stated.
  3. The choice is per device.
  4. Launch performance is documented as a constraint: the chosen route must render within the app's startup budget, and heavy surfaces defer their data loads.
  5. The choice takes effect on next launch.
- **Data:** Per-device launch route.
- **API and events:** Local persistence.
- **UI:** Launch route chooser.
- **Repo placement:** Settings -> General -> Startup.
- **Dependencies:** NCH-002, PBX-005, WND-002.
- **Acceptance:**
  - [ ] Safe-route filtering (unit test).
  - [ ] Override by deep link (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### SPN-002 Startup checks and their order

- **Parent / sub-features:** Parent surface: Settings -> General -> Startup.
- **What it does:** startup runs a documented, ordered set of checks (schema version, sync state, clock sanity); learners see failures only, never a progress screen for routine checks.
- **Rules and edge cases:**
  1. The check order and failure surfaces document in help (HLP block).
  2. A failed check renders its own recovery surface with one recommended action, per DTA rules.
  3. Routine checks never block the launch route; they surface in place after render.
  4. Clock sanity failures (device time far off) warn with consequences for scheduling, per DTM rules.
  5. Check results log to diagnostics without content.
- **Data:** Diagnostics entries.
- **API and events:** Local checks.
- **UI:** Failure surfaces.
- **Repo placement:** Settings -> General -> Startup; help.
- **Dependencies:** DGN-001, DTA-002, DTM-001, HLP-003.
- **Acceptance:**
  - [ ] Non-blocking routine checks (UI test).
  - [ ] Clock warning content (UI test).
- **Test plan:** UI.
- **Sources:** Our design; migration 012 anchor for schema checks.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### SPN-003 Background work at startup

- **Parent / sub-features:** Parent surface: Settings -> General -> Startup.
- **What it does:** the learner chooses whether non-urgent background work (index rebuilds, cache warming) runs at startup or waits for idle.
- **Rules and edge cases:**
  1. Choices: run at startup, idle-only, or ask when heavy; default idle-only on mobile and run-at-startup on desktop, documented.
  2. Heavy work never runs on battery below a documented threshold without the learner starting it.
  3. The choice never delays the launch route's first render, enforced.
  4. Background work states show in diagnostics, not on the launch surface.
  5. The choice persists per device.
- **Data:** Per-device work-policy flag.
- **API and events:** Local task scheduling.
- **UI:** Work-policy chooser.
- **Repo placement:** Settings -> General -> Startup.
- **Dependencies:** OFF-002, SPN-002, WKR-001.
- **Acceptance:**
  - [ ] First-render priority (performance test).
  - [ ] Battery threshold (unit test).
- **Test plan:** Performance; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### SPN-004 Startup tips rotation

- **Parent / sub-features:** Parent surface: Settings -> General -> Startup.
- **What it does:** the launch surface can show a rotating tip; the learner chooses its presence and topic groups.
- **Rules and edge cases:**
  1. The default shows tips on home launches only; route choices like review queue never carry tips.
  2. Topic groups toggle: study techniques, app features, Arabic locale notes; defaults all on.
  3. Tips come from the help catalog (HLP block), localized per locale.
  4. A tip never repeats until the pool cycles, documented.
  5. Turning tips off is immediate and remembered.
- **Data:** Per-device tip state.
- **API and events:** Reads the help catalog.
- **UI:** Tip chooser.
- **Repo placement:** Settings -> General -> Startup.
- **Dependencies:** HLP-002, OVL-001, SPN-001.
- **Acceptance:**
  - [ ] Route scoping (UI test).
  - [ ] Cycle-before-repeat (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic tips are native content in the catalog.

### SPN-005 Cold-start privacy

- **Parent / sub-features:** Parent surface: Settings -> General -> Startup.
- **What it does:** on cold start the app shows no record content until the unlock state resolves (LCK block); the launch surface renders structure only.
- **Rules and edge cases:**
  1. Titles and counts stay masked until unlock where locking is enabled, tested.
  2. The app switcher snapshot masks per platform capability, documented per platform.
  3. Notification content on the lock screen follows NTF privacy choices, independent of app state.
  4. The behavior documents in Settings -> Privacy with a pointer to startup settings.
  5. No preference weakens the masking; it is invariant, stated.
- **Data:** None.
- **API and events:** Local state.
- **UI:** Masked launch rendering.
- **Repo placement:** Settings -> General -> Startup; Settings -> Privacy.
- **Dependencies:** LCK-001, LCK-002, NTF-005.
- **Acceptance:**
  - [ ] Masked cold start (UI test).
  - [ ] Switcher masking per platform (manual scripted pass).
- **Test plan:** UI; manual.
- **Sources:** Our design; platform conventions.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
