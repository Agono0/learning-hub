# 13.213 List row density display (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: RWJ-001, RWJ-002, RWJ-003, RWJ-004, RWJ-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the RWJ block: row density choices for list surfaces (comfortable, standard, compact), what changes per density, and the density's interaction with type scaling. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### RWJ-001 Density choices contract

- **Parent / sub-features:** Parent surface: Settings -> Appearance -> List density.
- **What it does:** lists offer three densities: comfortable, standard (default) and compact; the choice applies to list surfaces app-wide.
- **Rules and edge cases:**
  1. Choices: comfortable, standard, compact; default standard, tested.
  2. The choice applies to library, workspace and settings lists alike, tested on each.
  3. The picker shows a live preview row at each density, tested.
  4. The choice persists per device and can sync with settings sync (SYN rules), stated.
  5. Density changes row padding and secondary-text visibility, never content, documented.
- **Data:** Per-device density choice.
- **API and events:** Local persistence; sync.
- **UI:** Density picker.
- **Repo placement:** Settings -> Appearance; list surfaces.
- **Dependencies:** LST-001, the Settings reading options, SYN-001.
- **Acceptance:**
  - [ ] Cross-surface application (UI tests).
  - [ ] Preview (UI test).
- **Test plan:** UI.
- **Sources:** Platform density guidance.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Picker labels localize; previews render in both locales.

### RWJ-002 What each density changes

- **Parent / sub-features:** Parent surface: Settings -> Appearance -> List density.
- **What it does:** the density contract lists exactly what changes: vertical padding, secondary lines, thumbnail size; nothing else differs.
- **Rules and edge cases:**
  1. Comfortable: larger padding, all secondary lines, full thumbnails; standard: default balance; compact: reduced padding, one secondary line, small thumbnails; the matrix documents.
  2. Compact never hides critical affordances (checks, badges), enforced.
  3. Row minimum heights respect the platform touch-target minimum at every density (ACC rules), enforced.
  4. Text sizes do not change with density; type size stays the type setting's job (TYP rules), documented.
  5. The matrix lists in help with a per-density sample.
- **Data:** None.
- **API and events:** None.
- **UI:** List rows.
- **Repo placement:** List surfaces.
- **Dependencies:** ACC-001, RWJ-001, TYP-001.
- **Acceptance:**
  - [ ] Matrix behavior (UI tests).
  - [ ] Touch targets (UI test).
- **Test plan:** UI.
- **Sources:** Platform design guidance.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Samples render in both locales.

### RWJ-003 Density and type scaling interaction

- **Parent / sub-features:** Parent surface: Settings -> Appearance -> List density.
- **What it does:** large type sizes expand rows beyond the density baseline; density never clamps text, and compact mode yields to accessibility sizes.
- **Rules and edge cases:**
  1. Type scaling grows row heights as needed at every density; text never truncates due to density alone (TYP rules), tested.
  2. At the largest type sizes, compact behaves as standard, with a one-line note in settings, tested.
  3. The interaction matrix (density x type size) documents in the spec notes.
  4. Density never affects line wrapping rules, documented.
  5. The settings note localizes and shows once per settings visit, not repeatedly, tested.
- **Data:** None.
- **API and events:** None.
- **UI:** List rows; settings note.
- **Repo placement:** List surfaces; settings.
- **Dependencies:** RWJ-001, RWJ-002, TYP-001.
- **Acceptance:**
  - [ ] No truncation (UI tests).
  - [ ] Compact yield (UI test).
- **Test plan:** UI.
- **Sources:** Accessibility knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Note text localizes.

### RWJ-004 Density in special lists

- **Parent / sub-features:** Parent surface: Settings -> Appearance -> List density.
- **What it does:** boards, galleries and the calendar keep their own layouts; the density choice applies to list-form surfaces only, and the docs say so.
- **Rules and edge cases:**
  1. The choice affects list surfaces; boards (BRD rules), galleries (GRL rules) and calendar views keep their own density behaviors, documented.
  2. Surfaces with their own density controls keep them; the global choice does not fight them, documented.
  3. The settings surface names the affected surface types honestly, tested.
  4. Mixed surfaces (list inside a board column) follow their host's rules, documented.
  5. Help lists which surfaces follow the global choice.
- **Data:** None.
- **API and events:** None.
- **UI:** List surfaces.
- **Repo placement:** List surfaces; settings.
- **Dependencies:** BRD-001, GRL-001, RWJ-001.
- **Acceptance:**
  - [ ] Scope correctness (UI tests).
  - [ ] Settings wording (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Help text localizes.

### RWJ-005 Density performance

- **Parent / sub-features:** Parent surface: Settings -> Appearance -> List density.
- **What it does:** compact mode raises the visible row count; list rendering holds its frame budget at every density on the reference device.
- **Rules and edge cases:**
  1. The contract: full frame-rate scrolling at every density on the reference device with typical content, stated.
  2. Row rendering reuses the same component at all densities; no separate code paths, documented.
  3. Switching density re-renders the visible rows without a reload flicker, tested.
  4. Long lists at compact density keep their scroll performance (the list performance rules), tested.
  5. The budget is a release checklist benchmark, documented.
- **Data:** None.
- **API and events:** None.
- **UI:** List surfaces.
- **Repo placement:** List surfaces.
- **Dependencies:** LST-001, RWJ-001.
- **Acceptance:**
  - [ ] Frame budget (manual benchmark).
  - [ ] No flicker (UI test).
- **Test plan:** Manual; UI.
- **Sources:** Platform performance knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** No locale-specific behavior.
