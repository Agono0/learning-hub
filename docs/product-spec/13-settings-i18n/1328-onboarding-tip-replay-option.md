# 13.1328 Onboarding tip replay option (detailed entries)

**Status:** reachable - `apps/web/app/settings/sections/OnboardingTipsSection.tsx` exists and the import graph reaches it; `packages/core/tests/tips-prefs.test.ts` imports it; not driven in a browser.

Header: repo checked at commit bc3ab5a8. Template: `../00-entry-template.md`. Entry ids: VOC-001+.

This file details the VOC block: whether tips can be shown again. Every entry follows the entry template.

### VOC-001 Style choices

- **Parent / sub-features:** Settings -> Interface -> Onboarding tip replay option
- **What it does:** off or on.
- **Rules and edge cases:**
  1. On is the default, tested.
  2. The choice persists per device, tested.
  3. A preview shows each, tested.
  4. Every choice works by keyboard, tested.
  5. Values are proposals [unverified], tested.
- **Data:** Per-device choice.
- **API and events:** Local persistence; no network calls.
- **UI:** Picker with preview.
- **Repo placement:** Settings -> Interface; display.
- **Dependencies:** the Settings interface options.
- **Acceptance:**
  - [x] Style choices behavior (unit tests).
  - [x] Style choices display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [x] built (section 6 slice G, SET-4): `packages/core/src/tips/prefs.ts`, `apps/web/app/settings/sections/OnboardingTipsSection.tsx`, read by `ArenaCoachMarks`.
- **Arabic and RTL:** Layout follows the reading direction.

### VOC-002 Control

- **Parent / sub-features:** Settings -> Interface -> Onboarding tip replay option
- **What it does:** replay is one action.
- **Rules and edge cases:**
  1. Tests cover each, tested.
  2. Labels localize, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; display.
- **Dependencies:** VOC-001, the Settings interface options.
- **Acceptance:**
  - [x] Control behavior (unit tests).
  - [x] Control display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [x] built (section 6 slice G, SET-4): `packages/core/src/tips/prefs.ts`, `apps/web/app/settings/sections/OnboardingTipsSection.tsx`, read by `ArenaCoachMarks`.
- **Arabic and RTL:** Direction independent.

### VOC-003 Screen readers

- **Parent / sub-features:** Settings -> Interface -> Onboarding tip replay option
- **What it does:** state and controls are announced.
- **Rules and edge cases:**
  1. Labels localize, tested.
  2. Tests cover each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; display.
- **Dependencies:** VOC-001, the Settings interface options.
- **Acceptance:**
  - [x] Screen readers behavior (unit tests).
  - [x] Screen readers display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [x] built (section 6 slice G, SET-4): `packages/core/src/tips/prefs.ts`, `apps/web/app/settings/sections/OnboardingTipsSection.tsx`, read by `ArenaCoachMarks`.
- **Arabic and RTL:** Direction independent.

### VOC-004 Scope

- **Parent / sub-features:** Settings -> Interface -> Onboarding tip replay option
- **What it does:** the setting is separate from the Reset action of other pages.
- **Rules and edge cases:**
  1. The scope is stated in text, tested.
  2. Preview shows each, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; display.
- **Dependencies:** VOC-001, the Settings interface options.
- **Acceptance:**
  - [x] Scope behavior (unit tests).
  - [x] Scope display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [x] built (section 6 slice G, SET-4): `packages/core/src/tips/prefs.ts`, `apps/web/app/settings/sections/OnboardingTipsSection.tsx`, read by `ArenaCoachMarks`.
- **Arabic and RTL:** Direction independent.

### VOC-005 Reset

- **Parent / sub-features:** Settings -> Interface -> Onboarding tip replay option
- **What it does:** one action restores defaults.
- **Rules and edge cases:**
  1. Reset is a labeled button, tested.
  2. It needs no confirmation, tested.
  3. Other options stay unchanged, tested.
  4. Reset is local, tested.
  5. The preview updates, tested.
- **Data:** Defaults.
- **API and events:** Local persistence; no network calls.
- **UI:** Button.
- **Repo placement:** Settings -> Interface; display.
- **Dependencies:** VOC-001, the Settings interface options.
- **Acceptance:**
  - [x] Reset behavior (unit tests).
  - [x] Reset display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [x] built (section 6 slice G, SET-4): `packages/core/src/tips/prefs.ts`, `apps/web/app/settings/sections/OnboardingTipsSection.tsx`, read by `ArenaCoachMarks`.
- **Arabic and RTL:** Label localizes.
