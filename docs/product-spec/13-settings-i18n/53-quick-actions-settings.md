# 13.53 Quick actions and shortcuts settings (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: QCK-001, QCK-002, QCK-003, QCK-004, QCK-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### QCK-001 Configurable quick actions

- **Parent / sub-features:** SET-001.
- **What it does:** the home quick-action row is configurable: the learner picks 3 of: add card, start review, add task, add note, start focus, search.
- **Rules and edge cases:**
  1. Exactly 3 slots; adding requires removing one, shown inline.
  2. The row order is drag-to-reorder.
  3. Choices sync per account.
  4. Removed default actions stay reachable from their normal screens.
- **Data:** Action list in settings store.
- **API and events:** Settings routes.
- **UI:** Slot editor.
- **Repo placement:** Settings; home.
- **Dependencies:** DSH-001, SET-001.
- **Acceptance:**
  - [ ] A fourth action cannot be added (handler test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Action names are catalog entries.

### QCK-002 Long-press app icon actions

- **Parent / sub-features:** QCK-001.
- **What it does:** the platform app-icon shortcut menu mirrors the first two quick actions plus open-review.
- **Rules and edge cases:**
  1. The menu updates within a minute of changing QCK-001 (`proposal`).
  2. Open-review is fixed as the first item and cannot be removed.
  3. The menu respects the WID-002 privacy mode by hiding item labels that reference deck names.
  4. Where the platform lacks the feature, the settings row says so instead of hiding.
- **Data:** As QCK-001.
- **API and events:** Platform bridge.
- **UI:** Shortcut menu.
- **Repo placement:** OS home screen.
- **Dependencies:** QCK-001, WID-002.
- **Acceptance:**
  - [ ] Menu items match settings after change (manual check).
- **Test plan:** Manual.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Labels follow locale.

### QCK-003 Gesture conflicts with RTL

- **Parent / sub-features:** QCK-001.
- **What it does:** swipe gestures in review mirror under RTL automatically, and the settings explain this rather than offering a direction toggle.
- **Rules and edge cases:**
  1. Gesture meaning stays constant (for example, swiping toward the left edge always means the same rating) while the visual direction mirrors.
  2. The settings row shows a live preview in the current direction.
  3. KBD shortcuts (KBD block) never mirror; letter keys stay physical.
  4. The explanation copy exists in both locales.
- **Data:** None.
- **API and events:** Local.
- **UI:** Preview row.
- **Repo placement:** Settings; review.
- **Dependencies:** ACC-001, KBD-001, QCK-001, SET-007.
- **Acceptance:**
  - [ ] Mirrored preview renders RTL correctly (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Mirroring is the core RTL behavior.

### QCK-004 Add-card default deck

- **Parent / sub-features:** QCK-001.
- **What it does:** the add-card quick action targets a default deck the learner picks, with last-used as an option.
- **Rules and edge cases:**
  1. Last-used is the default; a fixed deck is the alternative.
  2. The picker lists archived decks as unavailable with their archived state (DEK-003).
  3. Changing the default applies to all add-card entry points consistently.
  4. The choice syncs per account.
- **Data:** Default deck id in settings store.
- **API and events:** Settings routes; card routes.
- **UI:** Deck picker.
- **Repo placement:** Settings.
- **Dependencies:** DEK-003, QCK-001.
- **Acceptance:**
  - [ ] Archived default deck falls back with notice (handler test).
- **Test plan:** Handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### QCK-005 Focus quick-start presets

- **Parent / sub-features:** QCK-001.
- **What it does:** the start-focus quick action uses a preset duration the learner sets, skipping the setup screen.
- **Rules and edge cases:**
  1. Preset options come from the focus timer's supported range (verified `focus-timer.ts`).
  2. Long-pressing the action opens the full setup instead.
  3. The preset respects the focus soundscape setting (FCS block).
  4. The preset shows on the action as a subtitle.
- **Data:** Preset duration in settings store.
- **API and events:** Focus module.
- **UI:** Preset picker.
- **Repo placement:** Settings; focus.
- **Dependencies:** FCS-001, QCK-001.
- **Acceptance:**
  - [ ] Quick start begins a session of preset length (unit test).
- **Test plan:** Unit.
- **Sources:** Repo code (focus timer verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Duration strings localize.
