# 13.27 Gamification display settings (detailed entries)

**Status:** reachable - `packages/core/src/leagues.ts` exists and the import graph reaches it; `packages/core/tests/leagues.test.ts` imports it; not driven in a browser.

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: GAM-001, GAM-002, GAM-003, GAM-004, GAM-005, GAM-006. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### GAM-001 XP and level display

- **Parent / sub-features:** 13/01 general area.
- **What it does:** the user controls where XP and level show: full display (default), compact, or hidden.
- **Rules and edge cases:**
  1. Hidden removes XP from all surfaces including the weekly report (CAL-031 section toggle links).
  2. Hiding changes display only; XP still accrues per the verified `XP_REWARDS` and can be reshown anytime.
  3. Level displays use the verified `levelFromXp` computation with its cap (50).
  4. The setting syncs per account.
- **Data:** Display setting value.
- **API and events:** Settings sync.
- **UI:** Display mode picker.
- **Repo placement:** `xp.ts` (existing); settings.
- **Dependencies:** CAL-031, SET-007.
- **Acceptance:**
  - [ ] Hidden mode renders no XP element on the dashboard (UI test).
- **Test plan:** UI; unit (verified level math).
- **Sources:** Repo code (verified module).
- **Baseline:** [x] XP exists; [ ] display setting.
- **Arabic and RTL:** Numbers per FMT-001.

### GAM-002 Streak display and freeze

- **Parent / sub-features:** GAM-001.
- **What it does:** the user sets streak visibility and manages streak freezes (rest days that do not break the streak).
- **Rules and edge cases:**
  1. Visibility choices mirror GAM-001: full, compact, hidden.
  2. Freezes are earned or granted per the streak module's rules (verified `StreakState`); the setting shows the count and how they are earned.
  3. Weekend behavior follows the verified `isWeekend` with the user's weekend setting (CAL-002).
  4. Day boundaries follow the verified offsetMinutes tied to CAL-024.
- **Data:** Streak state (existing); display setting.
- **API and events:** Streak routes (existing).
- **UI:** Streak settings.
- **Repo placement:** `streaks.ts` (existing); settings.
- **Dependencies:** CAL-002, CAL-024, GAM-001.
- **Acceptance:**
  - [ ] A freeze day preserves the streak per the module (unit test, verified logic).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (verified module).
- **Baseline:** [x] streak exists; [ ] settings surface.
- **Arabic and RTL:** Strings are catalog entries.

### GAM-003 League participation

- **Parent / sub-features:** GAM-001.
- **What it does:** leagues (verified module exists) are opt-in: the user joins, leaves, or hides league surfaces entirely.
- **Rules and edge cases:**
  1. Default is not-joined; nothing league-related shows until the user joins.
  2. Leaving removes the user from standings immediately; history rows anonymize.
  3. Hidden mode suppresses league notifications (NTF block) and surfaces while keeping membership.
  4. League notifications follow NTF-056 tone rules: no demotion taunts.
- **Data:** Membership state; display setting.
- **API and events:** League routes (existing).
- **UI:** League settings.
- **Repo placement:** `leagues.ts` (existing); settings; notification-center.
- **Dependencies:** GAM-001, NTF-052, NTF-056.
- **Acceptance:**
  - [ ] A left league returns no standing for the user (handler test).
- **Test plan:** Handler; UI.
- **Sources:** Repo code (module verified to exist).
- **Baseline:** [~] leagues exist; [ ] settings surface.
- **Arabic and RTL:** Strings are catalog entries.

### GAM-004 Achievement notifications

- **Parent / sub-features:** GAM-001.
- **What it does:** achievement unlocks notify through a chosen channel (in-app default) with quiet-hours respect, or stay silent in a collection.
- **Rules and edge cases:**
  1. Channel choice per NTF block; silent mode collects unlocks in the achievements screen with an unread mark.
  2. Unlock copy follows NTF-056 tone rules.
  3. The achievements screen lists earned and locked items; locked items show criteria in plain words.
  4. Achievement dates stamp in the user's zone (CAL-024).
- **Data:** Achievement rows (existing concept).
- **API and events:** Notification-center; achievements routes.
- **UI:** Channel picker; achievements screen.
- **Repo placement:** Gamification area; notification-center.
- **Dependencies:** CAL-024, GAM-001, NTF-052, NTF-056.
- **Acceptance:**
  - [ ] Silent mode produces zero notifications on unlock (handler test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built as a setting.
- **Arabic and RTL:** Criteria strings are catalog entries with plural forms.

### GAM-005 Celebration intensity

- **Parent / sub-features:** ACC-026.
- **What it does:** the user picks how loud success feedback is: full animation, subtle, or text only.
- **Rules and edge cases:**
  1. Text-only replaces all celebration motion with a plain message, consistent with ACC-026's none mode.
  2. The setting applies to streak saves, level-ups and exam completion alike.
  3. Subtle uses opacity, not movement (ACC-026 rule).
  4. The setting syncs per account.
- **Data:** Setting value.
- **API and events:** Settings sync.
- **UI:** Intensity picker.
- **Repo placement:** App shell; gamification area.
- **Dependencies:** ACC-026, GAM-001.
- **Acceptance:**
  - [ ] Text-only mode renders no animation nodes on level-up (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Celebration strings are catalog entries.

### GAM-006 Gamification-free mode

- **Parent / sub-features:** GAM-001.
- **What it does:** one switch hides all gamification: XP, streaks, leagues, achievements; the app becomes pure utility.
- **Rules and edge cases:**
  1. The switch composes GAM-001..004 hidden states; individual settings remain for when it is off.
  2. Data still accrues silently; turning the mode off restores the previous display state.
  3. Exam surfaces never show gamification regardless (ARE-121 focus rule).
  4. The mode syncs per account.
- **Data:** Mode flag.
- **API and events:** Settings sync.
- **UI:** Mode switch.
- **Repo placement:** Settings.
- **Dependencies:** ARE-121, GAM-001, GAM-002, GAM-003, GAM-004.
- **Acceptance:**
  - [ ] The dashboard renders zero gamification elements in this mode (UI test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
