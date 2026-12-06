# 13.1042 Onboarding skip link wording (detailed entries)

**Status:** reachable - `apps/web/app/settings/sections/OnboardingTipsSection.tsx` exists and the import graph reaches it; `packages/core/tests/tips-prefs.test.ts` imports it; not driven in a browser.

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: LOB-002. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the LOB block: how the skip action of the onboarding tips is named. The "skip link" here is the Skip or Later button on an onboarding tip card (`ArenaCoachMarks`), not the keyboard bypass link that jumps to the main content (`apps/web/src/ui/SkipLink.tsx`, WCAG 2.4.1, spec 16.80), which has no wording setting. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### LOB-002 Plain words

- **Parent / sub-features:** Settings -> Interface -> Onboarding skip link wording
- **What it does:** skipping loses nothing.
- **Rules and edge cases:**
  1. Skip is always reachable, tested.
  2. Labels localize, tested.
  3. Tests cover each, tested.
  4. Preview shows each, tested.
  5. Help text explains, tested.
- **Data:** None.
- **API and events:** Local persistence; no network calls.
- **UI:** None.
- **Repo placement:** Settings -> Interface; display.
- **Dependencies:** , the Settings interface options.
- **Acceptance:**
  - [x] Plain words behavior (unit tests).
  - [x] Plain words display (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Platform and typography knowledge.
- **Baseline:** [x] built (section 6 slice G, SET-4): `packages/core/src/tips/prefs.ts`, `apps/web/app/settings/sections/OnboardingTipsSection.tsx`, read by `ArenaCoachMarks`.
- **Arabic and RTL:** Direction independent.
