# 13.138 Window state restore (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: WND-001, WND-002, WND-003, WND-004, WND-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the WND block: what window and view state the app restores across launches on desktop-class platforms. Applies to Electron targets (DEK-001) and resizable web layouts. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### WND-001 Window geometry restore

- **Parent / sub-features:** Parent surface: Settings -> Appearance -> Window.
- **What it does:** the learner chooses whether the app restores its window size and position across launches on desktop platforms.
- **Rules and edge cases:**
  1. The choice is per device, defaulting to on.
  2. Restored geometry validates against the current display setup; off-screen positions clamp to visible bounds.
  3. The stored geometry is per display configuration where distinguishable, documented.
  4. The choice applies to the main window only; dialogs follow their own rules.
  5. Turning restore off centers the window at default size each launch.
- **Data:** Per-device geometry record.
- **API and events:** Local persistence; no sync of geometry.
- **UI:** Restore toggle.
- **Repo placement:** Settings -> Appearance -> Window.
- **Dependencies:** DEK-001, VWS-001.
- **Acceptance:**
  - [ ] Off-screen clamping (unit test).
  - [ ] Off-mode default centering (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### WND-002 View route restore

- **Parent / sub-features:** Parent surface: Settings -> Appearance -> Window.
- **What it does:** the learner chooses whether the app reopens on the last-viewed route or a fixed home route.
- **Rules and edge cases:**
  1. The choice is per device, defaulting to last-viewed.
  2. Last-viewed restores only safe routes; in-progress flows (exam attempts, capture sheets) never auto-restore, documented.
  3. A launch argument or pinned shortcut can force the home route regardless.
  4. The choice applies per platform; mobile apps follow platform conventions instead.
  5. The docs list which routes count as safe.
- **Data:** Per-device route flag.
- **API and events:** Local persistence.
- **UI:** Route restore chooser.
- **Repo placement:** Settings -> Appearance -> Window.
- **Dependencies:** NCH-002 (deep links), WND-001.
- **Acceptance:**
  - [ ] Unsafe-route exclusion (unit test).
  - [ ] Forced-home argument honored (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### WND-003 Split pane layout restore

- **Parent / sub-features:** Parent surface: Settings -> Appearance -> Window.
- **What it does:** the learner chooses whether split pane ratios (list-detail layouts) persist across launches.
- **Rules and edge cases:**
  1. The choice is per device, defaulting to on.
  2. Ratios persist per layout type (decks, notes, review), not per individual record.
  3. Minimum pane sizes enforce regardless of stored ratios (ACC rules).
  4. Reset to defaults exists per layout type.
  5. The choice takes effect without restart.
- **Data:** Per-layout ratio records.
- **API and events:** Local persistence.
- **UI:** Split restore toggle; reset actions.
- **Repo placement:** Settings -> Appearance -> Window.
- **Dependencies:** TBL-001, WND-001.
- **Acceptance:**
  - [ ] Per-layout-type scope (unit test).
  - [ ] Minimum enforcement (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### WND-004 Zoom level persistence

- **Parent / sub-features:** Parent surface: Settings -> Appearance -> Window.
- **What it does:** the learner chooses whether the interface zoom level persists across launches, per platform.
- **Rules and edge cases:**
  1. The choice is per device, defaulting to on.
  2. Zoom persists per device, never synced (display hardware differs).
  3. Zoom bounds follow the accessibility ranges (ZOM block).
  4. System-level zoom changes do not overwrite the app's stored level.
  5. Reset to 100 percent exists in the zoom control surface.
- **Data:** Per-device zoom level.
- **API and events:** Local persistence.
- **UI:** Zoom persistence toggle.
- **Repo placement:** Settings -> Appearance -> Window; zoom controls.
- **Dependencies:** ACC-001, WND-001, ZOM-001.
- **Acceptance:**
  - [ ] No sync (code review check).
  - [ ] Bounds enforcement (unit test).
- **Test plan:** Code review; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### WND-005 Restore failure fallbacks

- **Parent / sub-features:** Parent surface: Settings -> Appearance -> Window.
- **What it does:** when stored window state is corrupt or unreadable, the app falls back to defaults silently and rewrites the record.
- **Rules and edge cases:**
  1. Corrupt records never block launch; defaults apply and the record rewrites on next save.
  2. A diagnostics note records the fallback event (no user dialog).
  3. Repeated failures surface in diagnostics (DGN block) with a repair suggestion.
  4. The fallback covers geometry, route, ratio and zoom records equally.
  5. The docs state restore data is disposable by design.
- **Data:** Diagnostics entries.
- **API and events:** Local persistence; diagnostics surface.
- **UI:** Diagnostics entries.
- **Repo placement:** Settings -> Appearance -> Window; Settings -> Support.
- **Dependencies:** DGN-001, WND-001.
- **Acceptance:**
  - [ ] No launch block (unit test).
  - [ ] Record rewrite (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
