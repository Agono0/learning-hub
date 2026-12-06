# 13.202 Search query history list display (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: QHL-001, QHL-002, QHL-003, QHL-004, QHL-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the QHL block: the recent-searches list in search, its size, clearing behavior and privacy stance. Search ranking itself lives in the SRH block; this file covers the history surface. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### QHL-001 History list scope and size

- **Parent / sub-features:** Parent surface: Settings -> Search -> History.
- **What it does:** the search field offers recent queries when focused; the list keeps a bounded count and shows most recent first.
- **Rules and edge cases:**
  1. The list holds the last twenty queries per surface group (library, workspace), documented.
  2. Duplicate queries move to the top rather than duplicating, tested.
  3. Entries store the query text only, never results or timestamps in the visible list, tested.
  4. The list appears on field focus before typing, tested.
  5. The feature toggles in settings; default on.
- **Data:** Recent query rows.
- **API and events:** Local persistence.
- **UI:** History list.
- **Repo placement:** Search surfaces.
- **Dependencies:** SRH-001, STG-001.
- **Acceptance:**
  - [ ] Bound and order (unit tests).
  - [ ] Deduplication (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** List renders RTL-correct; query text preserves direction.

### QHL-002 Per-entry removal and clear-all

- **Parent / sub-features:** Parent surface: Settings -> Search -> History.
- **What it does:** single entries remove with a swipe or action; a clear-all lives in settings with a confirmation-free but honest flow.
- **Rules and edge cases:**
  1. Each entry offers remove; removal is instant with undo in a transient snack, tested.
  2. Clear-all lives in search settings and acts immediately with a one-line confirmation after, documented.
  3. Clearing history never affects search ranking or content, stated.
  4. The locked section's searches never enter the general history list (LCK rules), enforced.
  5. Removal and clearing sync per the settings-sync choice (SYN rules), documented.
- **Data:** Recent query rows.
- **API and events:** Local persistence; sync.
- **UI:** List actions; settings.
- **Repo placement:** Search surfaces; settings.
- **Dependencies:** LCK-001, QHL-001, SYN-001.
- **Acceptance:**
  - [ ] Entry removal (UI test).
  - [ ] Locked exclusion (unit test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Action labels localize.

### QHL-003 History and on-device privacy

- **Parent / sub-features:** Parent surface: Settings -> Search -> History.
- **What it does:** query history stays on device by default; the docs state exactly what stores and what never leaves.
- **Rules and edge cases:**
  1. History stores locally; it syncs only when the learner enables settings sync (SYN rules), stated in help.
  2. History never feeds suggestions beyond the recent list itself; no trend analysis exists, enforced.
  3. History clears with the app data-clearing rules (RCL), tested.
  4. History is excluded from backups only if the platform backup excludes app data generally; the docs state the platform-dependent behavior honestly.
  5. The privacy stance lists in the search help article.
- **Data:** Recent query rows.
- **API and events:** Local persistence.
- **UI:** Help article.
- **Repo placement:** Search surfaces; help.
- **Dependencies:** QHL-001, RCL-002, SYN-001.
- **Acceptance:**
  - [ ] Local-only default (code review check).
  - [ ] Clear cascade (unit test).
- **Test plan:** Code review; unit.
- **Sources:** Platform backup knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Help text localizes.

### QHL-004 History display states

- **Parent / sub-features:** Parent surface: Settings -> Search -> History.
- **What it does:** the history list has defined states: empty, populated and filtered-by-prefix while typing; each state displays distinctly.
- **Rules and edge cases:**
  1. Empty state shows a one-line prompt instead of a blank list, tested.
  2. While typing, the list filters to matching history entries above live suggestions, with a visual separator, tested.
  3. History entries render with a clock-type icon to distinguish them from live suggestions, tested.
  4. Long queries truncate with ellipsis; the full query runs on selection, tested.
  5. The states list in the search spec notes.
- **Data:** None.
- **API and events:** Local persistence.
- **UI:** History list states.
- **Repo placement:** Search surfaces.
- **Dependencies:** QHL-001, SRH-001.
- **Acceptance:**
  - [ ] State rendering (UI tests).
  - [ ] Separator (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Truncation correct for Arabic; icons direction-neutral.

### QHL-005 History keyboard interaction

- **Parent / sub-features:** Parent surface: Settings -> Search -> History.
- **What it does:** the history list is fully keyboard navigable: arrows move, enter runs, and a modifier removes an entry.
- **Rules and edge cases:**
  1. Arrow keys move through history and suggestions in one continuous order, tested.
  2. Enter runs the highlighted query; the removal shortcut deletes the highlighted entry with announcement, tested.
  3. Focus never traps in the list; escape closes the list and keeps field focus, tested.
  4. Assistive tech announces entry position and that it is a past search, tested.
  5. The shortcuts list in the keyboard help article (KBD rules).
- **Data:** None.
- **API and events:** None.
- **UI:** List navigation.
- **Repo placement:** Search surfaces.
- **Dependencies:** ACC-002, KBD-001, QHL-001.
- **Acceptance:**
  - [ ] Navigation (UI test).
  - [ ] Announcements (manual scripted pass).
- **Test plan:** UI; manual.
- **Sources:** WCAG knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Announcements localize.
