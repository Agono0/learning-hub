# 13.206 Keyboard shortcut cheatsheet overlay (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: KSW-001, KSW-002, KSW-003, KSW-004, KSW-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the KSW block: the overlay that lists available shortcuts for the current surface, its grouping, search and accessibility behavior. Shortcut definitions live in the KBD block; this file covers the cheatsheet surface. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### KSW-001 Cheatsheet invocation and scope

- **Parent / sub-features:** Parent surface: Settings -> Keyboard -> Cheatsheet.
- **What it does:** a documented shortcut (or the help menu) opens an overlay listing the shortcuts available on the current surface.
- **Rules and edge cases:**
  1. The overlay opens from the help menu and a documented key, tested.
  2. Contents scope to the current surface first, with global shortcuts in their own section, tested.
  3. The overlay opens on the surface where it was invoked; it never navigates away, enforced.
  4. Surfaces with no shortcuts say so in one line instead of an empty overlay, tested.
  5. The overlay is a sheet that dismisses with escape, its invoking key, or a close control, tested.
- **Data:** None.
- **API and events:** None.
- **UI:** Cheatsheet overlay.
- **Repo placement:** Global; help menu.
- **Dependencies:** KBD-001, OVL-001.
- **Acceptance:**
  - [ ] Invocation paths (UI test).
  - [ ] Scope correctness (UI test).
- **Test plan:** UI.
- **Sources:** Platform shortcut guidance.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Overlay renders RTL-correct; shortcut glyphs direction-neutral.

### KSW-002 Grouping and ordering

- **Parent / sub-features:** Parent surface: Settings -> Keyboard -> Cheatsheet.
- **What it does:** shortcuts group by function (navigation, editing, actions) with the surface's most-used first; the grouping contract documents.
- **Rules and edge cases:**
  1. Groups: navigation, editing, surface actions, global; ordering within groups follows documented frequency-of-use choices.
  2. Group headers localize and collapse for long lists, tested.
  3. Each row shows the shortcut glyph combo and its action name, never one without the other, enforced.
  4. Rows are static text; the overlay is not an editor (remapping lives in KBD settings), documented.
  5. The grouping contract lists in the keyboard help article.
- **Data:** Shortcut registry.
- **API and events:** None.
- **UI:** Overlay groups.
- **Repo placement:** Cheatsheet overlay.
- **Dependencies:** KBD-001, KSW-001.
- **Acceptance:**
  - [ ] Group rendering (UI test).
  - [ ] Row completeness (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Group headers localize; glyph rendering consistent across locales.

### KSW-003 Filter field

- **Parent / sub-features:** Parent surface: Settings -> Keyboard -> Cheatsheet.
- **What it does:** a filter field narrows the list as the learner types action names; filtering searches localized names, not only glyphs.
- **Rules and edge cases:**
  1. The filter matches localized action names and the glyph text, tested in both locales.
  2. Filtering keeps group headers when a group has matches, tested.
  3. No-match state offers a one-line suggestion to check the surface context, tested.
  4. The filter field focuses automatically when the overlay opens, tested.
  5. Filter text clears on close; nothing persists, enforced.
- **Data:** None.
- **API and events:** None.
- **UI:** Filter field.
- **Repo placement:** Cheatsheet overlay.
- **Dependencies:** KSW-001, SRH-001.
- **Acceptance:**
  - [ ] Localized matching (UI tests).
  - [ ] No-match state (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Filter matches Arabic action names; RTL input correct.

### KSW-004 Cheatsheet accuracy contract

- **Parent / sub-features:** Parent surface: Settings -> Keyboard -> Cheatsheet.
- **What it does:** the overlay always reflects the actual registered shortcuts; a shortcut that is unavailable on the surface does not list.
- **Rules and edge cases:**
  1. Contents generate from the live shortcut registry, never a static list, enforced (code review check).
  2. Context-dependent shortcuts list only when their context applies, tested.
  3. Remapped shortcuts (KBD rules) show their current binding, tested.
  4. Platform conflicts that disable a shortcut remove it from the list with no placeholder, documented.
  5. The accuracy contract is a release checklist item, documented.
- **Data:** Shortcut registry.
- **API and events:** None.
- **UI:** Overlay list.
- **Repo placement:** Cheatsheet overlay.
- **Dependencies:** KBD-001, KSW-001.
- **Acceptance:**
  - [ ] Live registry (code review check).
  - [ ] Remap reflection (UI test).
- **Test plan:** Code review; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** No locale-specific behavior beyond names.

### KSW-005 Cheatsheet accessibility

- **Parent / sub-features:** Parent surface: Settings -> Keyboard -> Cheatsheet.
- **What it does:** the overlay is fully operable by keyboard and announces its contents structure to assistive tech.
- **Rules and edge cases:**
  1. Focus lands in the filter field on open and returns to the invoking surface on close, tested.
  2. Groups announce with their headers and row counts, tested.
  3. Every row is reachable and announces glyph plus action, tested.
  4. The overlay traps focus while open per the modal contract (OVL rules) and releases cleanly, tested.
  5. The behaviors list in the accessibility help article.
- **Data:** None.
- **API and events:** None.
- **UI:** Overlay accessibility.
- **Repo placement:** Cheatsheet overlay.
- **Dependencies:** ACC-002, KSW-001, OVL-001.
- **Acceptance:**
  - [ ] Focus behavior (manual scripted pass).
  - [ ] Announcements (manual scripted pass).
- **Test plan:** Manual.
- **Sources:** WCAG knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Announcements localize; RTL focus order correct.
