# 13.164 Layout presets (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: LYT-001, LYT-002, LYT-003, LYT-004, LYT-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the LYT block: named layout presets per surface family (list, grid, table, cards) with per-surface overrides. Related: TBL block (tables), MDE block (modes). Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### LYT-001 Layout preset model

- **Parent / sub-features:** Parent surface: Settings -> Appearance -> Layouts.
- **What it does:** each surface family (library, results, workspace lists) has a layout choice: list, grid or cards, where supported; support is documented per family.
- **Rules and edge cases:**
  1. The support matrix lists which families support which layouts; unsupported combinations never render in the chooser.
  2. The choice persists per family per device.
  3. Layout changes never affect data or ordering semantics, only presentation.
  4. The chooser previews each layout with the learner's real records, blurred where locked (LCK rules).
  5. The docs state layouts are presentation only.
- **Data:** Per-device per-family layout flags.
- **API and events:** Rendering layer.
- **UI:** Layout chooser with preview.
- **Repo placement:** Settings -> Appearance -> Layouts.
- **Dependencies:** LCK-001, MDE-001, TBL-001.
- **Acceptance:**
  - [ ] Support-matrix enforcement (UI test).
  - [ ] Presentation-only (code review check).
- **Test plan:** UI; code review.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Layouts mirror per ARE-033.

### LYT-002 Grid density and card content

- **Parent / sub-features:** Parent surface: Settings -> Appearance -> Layouts.
- **What it does:** grid and cards layouts offer density stops and content toggles (thumbnail, counts, last-opened line) per family.
- **Rules and edge cases:**
  1. Density stops are documented (comfortable, compact); minimum touch targets hold (ACC-005).
  2. Content toggles are per family; defaults show thumbnail and counts.
  3. Last-opened lines render relative times per FMT rules.
  4. Choices persist per device.
  5. The docs state content toggles never hide actions; actions live in row menus regardless.
- **Data:** Per-device density and content flags.
- **API and events:** Rendering layer.
- **UI:** Density and content choosers.
- **Repo placement:** Settings -> Appearance -> Layouts.
- **Dependencies:** ACC-005, FMT-003, LYT-001.
- **Acceptance:**
  - [ ] Minimum targets (UI test).
  - [ ] Action availability invariant (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### LYT-003 List row content

- **Parent / sub-features:** Parent surface: Settings -> Appearance -> Layouts.
- **What it does:** list layouts offer row-content choices: two-line or three-line rows, and which secondary field renders (updated time, counts, tag strip).
- **Rules and edge cases:**
  1. Secondary field choices list per family from a documented set.
  2. Tag strips render per TAG settings and truncate with an overflow count.
  3. Row height respects type scaling (TYP block); rows never clip text at large type sizes, tested.
  4. Choices persist per family per device.
  5. The docs state list layout is the accessibility reference layout; other layouts must not hide what it shows.
- **Data:** Per-device row-content flags.
- **API and events:** Rendering layer.
- **UI:** Row-content chooser.
- **Repo placement:** Settings -> Appearance -> Layouts.
- **Dependencies:** LYT-001, TAG-001, TYP-002.
- **Acceptance:**
  - [ ] No clipping at large type (UI test at max scale).
  - [ ] Secondary-field set (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design; WCAG knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### LYT-004 Per-surface overrides

- **Parent / sub-features:** Parent surface: Settings -> Appearance -> Layouts.
- **What it does:** individual surfaces can override the family layout (pin a specific deck list to grid); overrides list centrally with reset actions.
- **Rules and edge cases:**
  1. Overrides set from the surface's own view menu, marked as override.
  2. The central list shows all overrides with per-item reset and reset-all.
  3. Overrides persist per device; they never sync (WND pattern).
  4. Family changes do not clear overrides, stated (MDE-004 pattern).
  5. The override indicator renders on the surface itself, subtle.
- **Data:** Per-device override rows.
- **API and events:** Local persistence.
- **UI:** Override list; surface view menu.
- **Repo placement:** Settings -> Appearance -> Layouts; surfaces.
- **Dependencies:** LYT-001, MDE-004, WND-003.
- **Acceptance:**
  - [ ] Central list accuracy (UI test).
  - [ ] Family-change preservation (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### LYT-005 Layout performance contract

- **Parent / sub-features:** Parent surface: Settings -> Appearance -> Layouts.
- **What it does:** each layout documents its performance envelope (list cheapest, cards heaviest with thumbnails); the app falls back to list under memory pressure.
- **Rules and edge cases:**
  1. The envelope states per layout in help with rough device guidance.
  2. Memory-pressure fallback switches to list with a quiet notice; the learner's choice stays stored and restores next launch, documented.
  3. Thumbnail loading is lazy and cancellable (PNL-005 pattern).
  4. The fallback never triggers on capable devices in normal use, tested on documented reference hardware.
  5. The contract holds on all platforms (DEV-005).
- **Data:** None beyond layout flags.
- **API and events:** Rendering layer.
- **UI:** Fallback notice.
- **Repo placement:** Surfaces; help.
- **Dependencies:** DEV-005, LYT-001, PNL-005.
- **Acceptance:**
  - [ ] Fallback behavior (performance test).
  - [ ] Choice restoration (unit test).
- **Test plan:** Performance; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
