# 13.77 Focus mode depth (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: FDS-001, FDS-002, FDS-003, FDS-004, FDS-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### FDS-001 Focus session interruption handling

- **Parent / sub-features:** FCS-001.
- **What it does:** leaving the app during a focus session offers pause or end with the elapsed time credited honestly.
- **Rules and edge cases:**
  1. Paused sessions cap at 30 minutes (`proposal`) of pause; the cap shows when pausing.
  2. Ended-early sessions credit elapsed minutes, marked as partial in stats (INS block).
  3. The OS incoming-call case pauses automatically, stated in help.
  4. Interruption behavior is fixed, not a setting; the session screen explains it once.
  5. Focus streaks (verified streaks module) credit only completed sessions, stated on the streak screen.
- **Data:** Session rows with interruption state.
- **API and events:** Focus module.
- **UI:** Pause and end flows.
- **Repo placement:** Focus.
- **Dependencies:** FCS-001, HLP-001, INS-001.
- **Acceptance:**
  - [ ] Partial credit marked partial (unit test).
  - [ ] Pause cap enforced (unit test).
- **Test plan:** Unit.
- **Sources:** Repo code (focus verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### FDS-002 Focus soundscapes depth

- **Parent / sub-features:** FCS-001.
- **What it does:** soundscapes ship as bundled loops with per-sound volume and an off-timer that fades over 2 minutes (`proposal`).
- **Rules and edge cases:**
  1. All sounds bundle with the app; nothing streams (OFF-001 rules).
  2. Volume mixes against the media volume and remembers per sound.
  3. The fade-out applies when the timer ends mid-session-extension.
  4. Sound names are descriptive (rain, library), localized.
  5. Storage cost of sounds shows in STG-001 under audio.
- **Data:** Sound prefs in settings store.
- **API and events:** Focus soundscape module (verified).
- **UI:** Sound picker; mixer.
- **Repo placement:** Focus; settings.
- **Dependencies:** FCS-001, OFF-001, STG-001.
- **Acceptance:**
  - [ ] No network for sounds (manual check).
  - [ ] Per-sound volume persists (unit test).
- **Test plan:** Manual; unit.
- **Sources:** Repo code (focus-soundscape verified).
- **Baseline:** [~] soundscape exists; [ ] mixer depth.
- **Arabic and RTL:** Sound names are catalog entries.

### FDS-003 Focus goals and honesty

- **Parent / sub-features:** FDS-001.
- **What it does:** a weekly focus goal (minutes) tracks progress; the goal screen states that minutes measure presence, not learning.
- **Rules and edge cases:**
  1. The goal is weekly, not daily, to avoid day-failure framing.
  2. Progress shows against the goal with the remaining minutes.
  3. The goal never auto-increases; suggestions to raise it come with the learner's own average shown.
  4. Meeting the goal shows a quiet confirmation, no celebration pressure copy.
  5. The goal syncs per account.
- **Data:** Goal rows in settings store.
- **API and events:** Focus module; stats.
- **UI:** Goal screen.
- **Repo placement:** Focus; settings; stats.
- **Dependencies:** FDS-001, INS-001.
- **Acceptance:**
  - [ ] Weekly window computes correctly (unit test).
  - [ ] No auto-increase path exists (code review).
- **Test plan:** Unit; manual.
- **Sources:** Repo code (focus verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### FDS-004 Do-not-disturb integration

- **Parent / sub-features:** FDS-001.
- **What it does:** starting a focus session offers to enable OS do-not-disturb where the platform allows; the app never claims to block other apps.
- **Rules and edge cases:**
  1. The offer shows once with a per-device remember choice.
  2. Where the platform needs a permission, the flow states it plainly (verified permissions catalog pattern).
  3. Ending the session restores the prior DND state.
  4. The screen explicitly says app-blocking is not a feature, with a why note.
  5. The integration degrades silently to nothing where unsupported.
- **Data:** DND prefs on device.
- **API and events:** Platform bridge.
- **UI:** DND offer.
- **Repo placement:** Focus; settings.
- **Dependencies:** FDS-001, PER-006.
- **Acceptance:**
  - [ ] Prior DND state restored (manual check).
  - [ ] No app-blocking claim in copy (UI test).
- **Test plan:** Manual; UI.
- **Sources:** Repo code (permissions verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### FDS-005 Focus history and patterns

- **Parent / sub-features:** FDS-001.
- **What it does:** the focus stats view shows session history by day and time-of-day patterns, computed locally.
- **Rules and edge cases:**
  1. Time-of-day patterns show as a simple histogram with the learner's own labels (morning person note only as an editable label).
  2. History filters by week, month, all; ranges render locale-correct (FMT block).
  3. The view links the analytics settings (ANL block) for retention and export.
  4. Partial sessions (FDS-001) mark distinctly.
  5. All computation is local per ANL-001.
- **Data:** Computed from session rows.
- **API and events:** Focus module; metrics.
- **UI:** History view.
- **Repo placement:** Focus; stats.
- **Dependencies:** ANL-001, FDS-001, FMT-001, INS-001.
- **Acceptance:**
  - [ ] Histogram matches fixtures (unit test).
  - [ ] Partial markers present (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (focus, metrics verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Labels and ranges localize.
