# 13.147 Board and dashboard tile layout (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: BRD-001, BRD-002, BRD-003, BRD-004, BRD-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the BRD block: stats and overview boards built from tiles (charts, counters, lists), their layout and data display preferences. Data computation lives in `insights.ts`/`metrics.ts`; this file governs presentation. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### BRD-001 Tile catalog and placement

- **Parent / sub-features:** Parent surface: Settings -> Stats -> Boards.
- **What it does:** boards compose from a documented tile catalog (streak, due forecast, time this week, retention, recent results); the learner places and sizes tiles.
- **Rules and edge cases:**
  1. The catalog lists each tile with its data source and refresh behavior, documented.
  2. Placement is drag with keyboard alternative (KBD-004); sizes snap to documented stops.
  3. A tile appears at most once per board.
  4. The layout persists per device; layouts never sync.
  5. Removing a tile never deletes data, stated.
- **Data:** Per-device board layout rows.
- **API and events:** Reads metrics and insights outputs.
- **UI:** Board editor.
- **Repo placement:** Settings -> Stats -> Boards; stats surfaces.
- **Dependencies:** ANL-001, KBD-004, MTR-001.
- **Acceptance:**
  - [ ] One-instance rule (unit test).
  - [ ] Layout persistence (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Tile titles localize.

### BRD-002 Tile refresh and caching

- **Parent / sub-features:** Parent surface: Settings -> Stats -> Boards.
- **What it does:** tiles cache their computed data and label their freshness; the learner chooses the refresh cadence per board.
- **Rules and edge cases:**
  1. Cadence choices: on open, hourly, or manual; default on open.
  2. Every tile shows its computed-at time on an info affordance (CTX-004 pattern).
  3. Manual refresh is per tile or per board, with per-board also refreshing on pull-down.
  4. Cadence never triggers background network calls beyond the sync schedule (SYN rules), stated.
  5. Cached values render with a stale marker past the documented threshold.
- **Data:** Per-board cadence flag; tile cache.
- **API and events:** Reads local computation cache.
- **UI:** Cadence chooser.
- **Repo placement:** Settings -> Stats -> Boards.
- **Dependencies:** BRD-001, CTX-004, SYN-002.
- **Acceptance:**
  - [ ] Freshness labeling (UI test).
  - [ ] No background network beyond sync (code review check).
- **Test plan:** UI; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Relative times localize per FMT rules.

### BRD-003 Multiple boards

- **Parent / sub-features:** Parent surface: Settings -> Stats -> Boards.
- **What it does:** learners keep multiple named boards (for example, daily, exam season); boards switch from a tab strip.
- **Rules and edge cases:**
  1. Boards are learner-named, plain text, private.
  2. Board count caps at a documented limit (default 8).
  3. The active board persists per device.
  4. Duplicating a board copies layout, never data.
  5. Deleting a board confirms with its tile count (DLG rules).
- **Data:** Board rows with names.
- **API and events:** Local persistence.
- **UI:** Board tab strip; board manager.
- **Repo placement:** Settings -> Stats -> Boards.
- **Dependencies:** BRD-001, DLG-002.
- **Acceptance:**
  - [ ] Cap enforcement (unit test).
  - [ ] Duplicate layout-only (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Board names accept Arabic.

### BRD-004 Tile empty and error states

- **Parent / sub-features:** Parent surface: Settings -> Stats -> Boards.
- **What it does:** every tile defines its empty state (no data yet) and error state (computation failed); both render in place, never blank.
- **Rules and edge cases:**
  1. Empty states explain what the tile will show and the first action to get data, one line each.
  2. Error states show a retry action and log to diagnostics (DGN block) without content.
  3. A failing tile never blocks the board or other tiles.
  4. The states document per tile in the catalog.
  5. Error copy states what was not shown, never invented values.
- **Data:** Diagnostics entries.
- **API and events:** Reads computation results.
- **UI:** Tile states.
- **Repo placement:** Stats surfaces.
- **Dependencies:** BRD-001, DGN-001.
- **Acceptance:**
  - [ ] In-place rendering (UI test).
  - [ ] Tile isolation (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Both states localize.

### BRD-005 Board sharing as image

- **Parent / sub-features:** Parent surface: Settings -> Stats -> Boards.
- **What it does:** a board exports as an image snapshot for sharing; the snapshot carries a generated-on date and the app's name.
- **Rules and edge cases:**
  1. The snapshot renders current tile values at capture, marked as a snapshot.
  2. The learner reviews the rendered image before any share sheet opens, always.
  3. The image contains no record identifiers, only displayed values, documented.
  4. Share targets come from the platform share sheet; the app never posts directly.
  5. The feature states that snapshots are static and can age.
- **Data:** Generated images, discarded after share.
- **API and events:** Reads tile values; platform share sheet.
- **UI:** Share-as-image action.
- **Repo placement:** Stats surfaces.
- **Dependencies:** BRD-001, SHS-003.
- **Acceptance:**
  - [ ] Review-before-share (UI test).
  - [ ] No identifiers in image (code review check).
- **Test plan:** UI; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Snapshot labels render in the capture-time locale.
