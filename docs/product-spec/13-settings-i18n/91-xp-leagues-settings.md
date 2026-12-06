# 13.91 XP and leagues settings depth (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: XPL-001, XPL-002, XPL-003, XPL-004, XPL-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### XPL-001 XP event visibility

- **Parent / sub-features:** GAM-001.
- **What it does:** a settings screen lists which actions award XP and how much, generated from the XP module's event table.
- **Rules and edge cases:**
  1. The list matches the verified xp.ts events exactly; drift fails CI.
  2. Each event shows its daily cap where one exists.
  3. The list states that XP values are app-internal and buy nothing.
  4. The screen links the ANL analytics settings for the underlying data.
  5. No event list item is ever hidden to steer behavior.
- **Data:** Generated from XP module.
- **API and events:** XP module.
- **UI:** Event list.
- **Repo placement:** Settings; gamification.
- **Dependencies:** ANL-001, GAM-001.
- **Acceptance:**
  - [ ] List matches module (CI test).
  - [ ] Caps shown (UI test).
- **Test plan:** CI; UI.
- **Sources:** Repo code (xp verified).
- **Baseline:** [~] XP exists; [ ] visibility screen.
- **Arabic and RTL:** Event names are catalog entries.

### XPL-002 League participation toggle

- **Parent / sub-features:** XPL-001.
- **What it does:** league participation (verified leagues module) is opt-in; opting out removes the learner from boards and stops league notifications.
- **Rules and edge cases:**
  1. Opting out mid-week takes effect next week; the screen says so.
  2. Opted-out learners keep XP and streaks; only ranking disappears.
  3. The toggle states what league data others saw while participating (alias and XP, never content).
  4. Rejoining starts in the placement rules of the league module, stated plainly.
  5. The toggle syncs per account.
- **Data:** Participation flag in settings store.
- **API and events:** Leagues module.
- **UI:** Participation toggle.
- **Repo placement:** Settings; gamification.
- **Dependencies:** GAM-001, XPL-001.
- **Acceptance:**
  - [ ] Board absence after opt-out (handler test).
  - [ ] XP unaffected (unit test).
- **Test plan:** Handler; unit.
- **Sources:** Repo code (leagues verified).
- **Baseline:** [~] leagues exist; [ ] toggle.
- **Arabic and RTL:** Strings are catalog entries.

### XPL-003 League privacy and alias

- **Parent / sub-features:** XPL-002.
- **What it does:** league boards show the learner's alias (PFL-001) with a league-specific override option.
- **Rules and edge cases:**
  1. The board never shows real names unless the learner typed one as their alias.
  2. The override applies from the next board refresh.
  3. XP totals on boards show rounded values where the league module rounds them (verified behavior), stated honestly.
  4. The board shows region as broad region only when the learner set it.
  5. Leaving leagues clears board rows per the leagues module's own retention.
- **Data:** Alias override in settings store.
- **API and events:** Leagues module.
- **UI:** Alias settings.
- **Repo placement:** Settings; gamification; privacy.
- **Dependencies:** PFL-001, XPL-002.
- **Acceptance:**
  - [ ] Alias renders on board (handler test).
  - [ ] Region opt-in only (unit test).
- **Test plan:** Handler; unit.
- **Sources:** Repo code (leagues verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Aliases render bidi-safe.

### XPL-004 Gamification fatigue controls

- **Parent / sub-features:** GAM-001.
- **What it does:** one screen controls all gamification surfaces: XP popups, league panels, milestone cards (STK-004), with an all-off mode.
- **Rules and edge cases:**
  1. All-off keeps tracking running silently; stats stay visible in the stats screens.
  2. The screen states what keeps recording under all-off.
  3. Individual surfaces toggle back on without re-enabling everything.
  4. The setting syncs per account.
  5. No surface re-enables itself after updates.
- **Data:** Surface flags in settings store.
- **API and events:** XP and leagues modules.
- **UI:** Fatigue controls.
- **Repo placement:** Settings; gamification.
- **Dependencies:** GAM-001, STK-004, XPL-001, XPL-002.
- **Acceptance:**
  - [ ] All-off hides all surfaces (UI test).
  - [ ] Tracking continues (unit test).
- **Test plan:** UI; unit.
- **Sources:** Repo code (xp, leagues verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### XPL-005 XP and league data handling

- **Parent / sub-features:** XPL-001.
- **What it does:** XP history exports with analytics (ANL-004) and deletes with ANL-005; league history shows past weeks with outcomes.
- **Rules and edge cases:**
  1. League history lists week, league tier and outcome, per the leagues module's data.
  2. Deletion of analytics data resets league standing to placement, stated in the ANL-005 flow.
  3. XP totals are recomputable from the event log; a repair action exists in Advanced (DVO block).
  4. The export marks XP rows by event type from the verified table.
  5. No league data ever includes other learners' data beyond what boards show.
- **Data:** League history rows.
- **API and events:** Leagues module; export route.
- **UI:** History view; repair action.
- **Repo placement:** Settings; gamification; advanced.
- **Dependencies:** ANL-004, ANL-005, DVO-003, XPL-001.
- **Acceptance:**
  - [ ] Repair recomputes total (unit test).
  - [ ] Export covers event types (unit test).
- **Test plan:** Unit.
- **Sources:** Repo code (xp, leagues verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
