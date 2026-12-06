# 13.133 List behavior preferences (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: LST-001, LST-002, LST-003, LST-004, LST-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### LST-001 Scroll position memory

- **Parent / sub-features:** NVG-001.
- **What it does:** lists remember scroll position per surface per session; returning to a list restores position where the item set is unchanged.
- **Rules and edge cases:**
  1. Changed item sets (new items above) restore by item identity where possible, stated.
  2. The memory clears on app restart, stated.
  3. Refresh actions reset position to top with the reset stated.
  4. The behavior lists in the settings info text.
  5. Exam lists during active windows always open at the relevant item, stated.
- **Data:** Scroll state per session.
- **API and events:** Layout system.
- **UI:** List surfaces.
- **Repo placement:** Global.
- **Dependencies:** ARE-226, NVG-001.
- **Acceptance:**
  - [ ] Identity-based restore (unit test).
  - [ ] Session scoping (unit test).
- **Test plan:** Unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### LST-002 Swipe action configuration

- **Parent / sub-features:** EGN-004.
- **What it does:** list-row swipes (archive, flag, delete) configure per list type with the destructive ones following SFT rules.
- **Rules and edge cases:**
  1. Each list type's swipe map lists in settings with previews.
  2. Delete swipes confirm per SFT-001 class regardless of gesture, stated.
  3. Left-handed mirroring (EGN-001) applies to swipe directions.
  4. Swipes disable per list where the learner prefers buttons only.
  5. The configuration syncs per account.
- **Data:** Swipe prefs per list type.
- **API and events:** Layout system.
- **UI:** Swipe settings.
- **Repo placement:** Settings; accessibility; lists.
- **Dependencies:** EGN-001, EGN-004, SFT-001.
- **Acceptance:**
  - [ ] Confirm on destructive (UI test).
  - [ ] Mirroring correct (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** RTL swipe directions tested.

### LST-003 Selection model behavior

- **Parent / sub-features:** LST-001.
- **What it does:** multi-select in lists follows one model: long-press or edit-mode entry, range select where supported, count always visible.
- **Rules and edge cases:**
  1. The model documents per surface with its entry methods.
  2. Selection count shows with the bulk-action bar (BRW-003 conventions).
  3. Selection survives scrolling and filtering within the session.
  4. Keyboard selection shortcuts list in KBD-004.
  5. Exiting the surface clears selection, stated.
- **Data:** Selection state per session.
- **API and events:** Layout system.
- **UI:** List surfaces.
- **Repo placement:** Global.
- **Dependencies:** BRW-003, KBD-004, LST-001.
- **Acceptance:**
  - [ ] Survival across filter (UI test).
  - [ ] Count visible (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### LST-004 Empty and loading states

- **Parent / sub-features:** LST-001.
- **What it does:** every list defines its empty state (why empty, what to do) and loading state (skeleton or spinner per surface), in the registry.
- **Rules and edge cases:**
  1. Empty states distinguish never-had-content from filtered-to-empty, with different actions.
  2. Loading states never fake content; skeletons match the list's row shape.
  3. Error states name the cause class with retry.
  4. The registry lists states per list; drift fails CI.
  5. All states exist in both locales.
- **Data:** List-state registry.
- **API and events:** Layout system.
- **UI:** List surfaces.
- **Repo placement:** Global.
- **Dependencies:** DLG-004, LST-001, TRB-001.
- **Acceptance:**
  - [ ] Registry drift check (CI test).
  - [ ] Empty-state distinction (UI test).
- **Test plan:** CI; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Both locales ship.

### LST-005 List performance budgets

- **Parent / sub-features:** LST-001.
- **What it does:** list rendering follows frame budgets per device class; the docs state the budgets and the degradation order when exceeded.
- **Rules and edge cases:**
  1. The degradation order (images first, then badges, then animations) lists in the docs.
  2. Budgets measure in CI with fixture lists; regressions flag.
  3. The learner never configures budgets; they are product constants, stated.
  4. Low-memory profiles (HDW-004) start degraded, stated.
  5. The docs link the performance settings (DSH-001) that affect budgets.
- **Data:** Budget constants.
- **API and events:** Layout system.
- **UI:** None directly.
- **Repo placement:** Docs; global.
- **Dependencies:** DSH-001, HDW-004, LST-001.
- **Acceptance:**
  - [ ] CI budget check (CI test).
  - [ ] Degradation order (unit test).
- **Test plan:** CI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
