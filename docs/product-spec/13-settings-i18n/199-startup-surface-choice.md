# 13.199 Startup surface choice (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: ZFR-001, ZFR-002, ZFR-003, ZFR-004, ZFR-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.

This file details the ZFR block: what the app opens on launch (last surface, home, or a chosen surface), restore behavior after crashes, and cold-start performance. Every entry follows the entry template.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### ZFR-001 Startup destination choices

- **Parent / sub-features:** Parent surface: Settings -> General -> Startup.
- **What it does:** the learner chooses what opens on launch: restore the last surface, open home, or open a chosen surface; the choice documents per option.
- **Rules and edge cases:**
  1. Choices: last surface (default), home, or a specific surface picked from a list, tested.
  2. The chosen-surface option offers a fixed list of top-level surfaces, never deep content, documented.
  3. The choice persists per device and can sync with settings sync (SYN rules), stated.
  4. Changing the choice applies from the next cold start, tested.
  5. Help states the choice affects launches only, never notifications or deep links.
- **Data:** Per-device startup pref.
- **API and events:** Local persistence; sync.
- **UI:** Startup picker.
- **Repo placement:** Settings -> General -> Startup.
- **Dependencies:** STG-001, SYN-001.
- **Acceptance:**
  - [ ] Choice behavior (UI tests).
  - [ ] List contents (UI test).
- **Test plan:** UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Picker labels localize.

### ZFR-002 Last-surface restore fidelity

- **Parent / sub-features:** Parent surface: Settings -> General -> Startup.
- **What it does:** last-surface restore returns the learner to the surface with its scroll position; it never restores into a modal or mid-edit state unexpectedly.
- **Rules and edge cases:**
  1. Restore returns the surface and its scroll position, tested.
  2. Open modals and unsaved edit sessions do not restore as-is; the surface opens in its stable state with drafts per the draft rules (DFN), documented.
  3. If the last surface no longer exists (deleted content), startup falls back to its parent surface with a one-line notice, tested.
  4. Restore never re-triggers actions taken on that surface (no replay of submissions), enforced.
  5. Locked surfaces require their normal unlock after restore (LCK rules), enforced.
- **Data:** Startup state snapshot.
- **API and events:** Local persistence.
- **UI:** Restore behavior.
- **Repo placement:** Global.
- **Dependencies:** DFN-001, LCK-001, ZFR-001.
- **Acceptance:**
  - [ ] Fidelity (UI tests).
  - [ ] No replay (code review check).
- **Test plan:** UI; code review.
- **Sources:** Platform lifecycle knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Fallback notice localizes.

### ZFR-003 Deep links and notifications versus startup choice

- **Parent / sub-features:** Parent surface: Settings -> General -> Startup.
- **What it does:** deep links and notification taps always open their target, overriding the startup destination choice for that launch.
- **Rules and edge cases:**
  1. A launch from a deep link or notification opens the target directly, whatever the startup choice says, tested.
  2. After the target, back navigation follows the navigation contract (NVG rules), including a path to home.
  3. The startup choice applies only to plain icon launches, documented.
  4. A deep link that fails to resolve falls back to the startup choice with a notice, tested.
  5. The behaviors list in the startup help article.
- **Data:** None.
- **API and events:** Local persistence.
- **UI:** Launch routing.
- **Repo placement:** Global.
- **Dependencies:** NVG-001, ZFR-001.
- **Acceptance:**
  - [ ] Override behavior (UI tests).
  - [ ] Fallback (UI test).
- **Test plan:** UI.
- **Sources:** Platform deep-link knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Fallback notice localizes.

### ZFR-004 Cold start performance contract

- **Parent / sub-features:** Parent surface: Settings -> General -> Startup.
- **What it does:** cold start shows a usable surface within a documented budget on the reference device; restore work never blocks first paint.
- **Rules and edge cases:**
  1. The budget states a target cold-start time to first interactive paint on the reference device, documented.
  2. Restore of scroll positions and secondary panes happens after first paint, tested.
  3. Heavy migrations never run on the startup path; they run with progress display where needed, documented.
  4. A splash screen shows only while the first surface prepares; no artificial delays, enforced.
  5. The budget is a release checklist item with a benchmark script, documented.
- **Data:** None.
- **API and events:** None.
- **UI:** Startup path.
- **Repo placement:** Global.
- **Dependencies:** ZFR-001, ZFR-002.
- **Acceptance:**
  - [ ] Budget benchmark (manual run).
  - [ ] No blocking restore (code review check).
- **Test plan:** Manual; code review.
- **Sources:** Platform performance knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** No locale-specific behavior.

### ZFR-005 Startup after crash or update

- **Parent / sub-features:** Parent surface: Settings -> General -> Startup.
- **What it does:** after a crash or an app update, startup follows the same destination choice, with recovery handled by the draft rules and update notes by the update surface.
- **Rules and edge cases:**
  1. A crash does not change the startup destination; the chosen flow runs normally, tested.
  2. Unsaved work recovers through the draft recovery flow (DFN rules), not through special startup screens, documented.
  3. After an update with learner-facing changes, the what's-new display appears once over the normal startup surface (UPG rules), tested.
  4. Repeated crash loops show a safe-start option that opens home with an explanatory line, documented.
  5. The behaviors list in the startup help article.
- **Data:** Crash flag (local).
- **API and events:** Local persistence.
- **UI:** Startup routing.
- **Repo placement:** Global.
- **Dependencies:** DFN-003, UPG-001, ZFR-001, ZFR-002.
- **Acceptance:**
  - [ ] Crash consistency (UI test).
  - [ ] Safe-start (manual pass).
- **Test plan:** UI; manual.
- **Sources:** Platform lifecycle knowledge.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Safe-start text localizes.
