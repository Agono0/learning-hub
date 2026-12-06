# 13.28 Focus timer settings (detailed entries)

**Status:** reachable - `packages/core/src/focus-timer.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: FCS-001, FCS-002, FCS-003, FCS-004, FCS-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### FCS-001 Timer duration presets

- **Parent / sub-features:** 13/01 general area.
- **What it does:** the user edits the focus timer's duration presets and picks the default session length.
- **Rules and edge cases:**
  1. Presets accept 5 to 180 minutes (`proposal` bounds); up to 6 presets show in the picker.
  2. The default preset is what the start button uses without opening the picker.
  3. Changes never affect a running timer.
  4. The exam timer never uses these presets (ARE-198 owns exam timing).
- **Data:** Preset values per device.
- **API and events:** Local store.
- **UI:** Preset editor.
- **Repo placement:** `focus-timer.ts` (existing); settings.
- **Dependencies:** ARE-198.
- **Acceptance:**
  - [ ] A running timer keeps its duration across a preset edit (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (module verified to exist).
- **Baseline:** [ ] settings surface not built.
- **Arabic and RTL:** Durations format per FMT-003.

### FCS-002 Break structure

- **Parent / sub-features:** FCS-001.
- **What it does:** the user sets break lengths after focus sessions: short break duration, long break duration, and how many sessions trigger a long break.
- **Rules and edge cases:**
  1. Bounds: short 1..30, long 5..60 minutes (`proposal`); long break every 2..8 sessions, default 4.
  2. Breaks are skippable and extendable once by 5 minutes.
  3. Break end notifies through the NTF block with PER-003 fallback.
  4. The structure shows on the timer screen before starting.
- **Data:** Break settings per device.
- **API and events:** Local store.
- **UI:** Break settings; timer screen.
- **Repo placement:** `focus-timer.ts` (existing); settings.
- **Dependencies:** FCS-001, NTF-052, PER-003.
- **Acceptance:**
  - [ ] The long break lands after the configured count (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (module verified to exist).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### FCS-003 Focus lock strictness

- **Parent / sub-features:** FCS-001.
- **What it does:** where the platform supports app blocking (`focus-lock.ts`, verified to exist), the user picks strictness: soft (warning) or hard (blocked list enforced).
- **Rules and edge cases:**
  1. The blocked list edits here; entries are apps or sites the user names.
  2. Soft mode logs overrides with a note field; hard mode allows emergency exit with a 30-second hold (`proposal`).
  3. Strictness never applies during exams; ARE-196 governs those.
  4. The setting is per device.
- **Data:** Lock settings and blocklist per device.
- **API and events:** Local store; platform blocker.
- **UI:** Strictness picker; blocklist editor.
- **Repo placement:** `focus-lock.ts` (existing); settings.
- **Dependencies:** ARE-196, FCS-001.
- **Acceptance:**
  - [ ] Hard mode blocks a fixture list entry (platform test where supported).
- **Test plan:** Manual; unit (state).
- **Sources:** Repo code (module verified to exist).
- **Baseline:** [ ] settings surface not built.
- **Arabic and RTL:** Strings are catalog entries.

### FCS-004 Soundscape settings

- **Parent / sub-features:** FCS-001.
- **What it does:** the user picks a focus soundscape (verified module exists), its volume, and whether it ducks during notifications.
- **Rules and edge cases:**
  1. Soundscapes ship with the app; no streaming (SYN-004 respected).
  2. Volume is independent of the device volume and remembered per soundscape.
  3. Ducking lowers, never mutes; the setting offers off.
  4. A stop-with-timer option ends audio when the session ends.
- **Data:** Audio settings per device.
- **API and events:** Local store; audio engine.
- **UI:** Soundscape picker; volume.
- **Repo placement:** `focus-soundscape.ts` (existing); settings.
- **Dependencies:** FCS-001, SYN-004.
- **Acceptance:**
  - [ ] Stop-with-timer ends playback at session end (manual check).
- **Test plan:** Manual; unit (state).
- **Sources:** Repo code (module verified to exist).
- **Baseline:** [ ] settings surface not built.
- **Arabic and RTL:** Soundscape names are catalog entries.

### FCS-005 Focus session logging

- **Parent / sub-features:** FCS-001.
- **What it does:** the user chooses what focus sessions record: duration only (default) or duration plus linked deck or exam.
- **Rules and edge cases:**
  1. Linked sessions feed the weekly report's focus rows (verified `WeeklyFocusRow`).
  2. Duration-only mode stores no content references.
  3. Deleting focus history is one action under BAK-006.
  4. Sessions stamp in the user's zone (CAL-024).
- **Data:** Focus session rows (existing concept).
- **API and events:** Focus routes.
- **UI:** Logging picker; history link.
- **Repo placement:** `focus.ts` (existing); settings.
- **Dependencies:** BAK-006, CAL-024, CAL-031, FCS-001.
- **Acceptance:**
  - [ ] Duration-only rows contain no content ids (unit test).
- **Test plan:** Unit; handler.
- **Sources:** Repo code (verified report rows).
- **Baseline:** [ ] settings surface not built.
- **Arabic and RTL:** Strings are catalog entries.
