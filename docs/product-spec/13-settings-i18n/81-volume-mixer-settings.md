# 13.81 Volume and mixer settings (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: VLM-001, VLM-002, VLM-003, VLM-004, VLM-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### VLM-001 Per-surface volume levels

- **Parent / sub-features:** SND-001.
- **What it does:** card audio, speech (ARE-322), soundscapes and UI sounds each carry their own level in a mixer.
- **Rules and edge cases:**
  1. Levels persist per surface and sync per account.
  2. The mixer previews each surface with a sample at the chosen level.
  3. The OS volume always applies on top; the mixer states this.
  4. Muting a surface keeps its others; a master mute exists separately (SND block).
  5. Levels apply immediately without restart.
- **Data:** Level map in settings store.
- **API and events:** Audio module.
- **UI:** Mixer.
- **Repo placement:** Settings; audio.
- **Dependencies:** ARE-322, FDS-002, SND-001.
- **Acceptance:**
  - [ ] Per-surface persistence (unit test).
  - [ ] Preview plays at level (manual check).
- **Test plan:** Unit; manual.
- **Sources:** Repo code (audio verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Surface names are catalog entries.

### VLM-002 Auto-ducking between surfaces

- **Parent / sub-features:** VLM-001.
- **What it does:** when card audio plays, soundscapes duck by a fixed 50 percent (`proposal`) and restore after.
- **Rules and edge cases:**
  1. Ducking is always on and not configurable; the behavior states on the mixer screen.
  2. Speech (ARE-322) pauses soundscapes entirely rather than ducking.
  3. Ducking transitions ramp over 300ms (`proposal`), no hard cuts.
  4. Reduced-motion settings do not affect audio ramps; stated in help.
  5. The behavior applies in exams identically to review.
- **Data:** None.
- **API and events:** Audio module.
- **UI:** Mixer note.
- **Repo placement:** Settings; audio.
- **Dependencies:** ARE-322, SND-001, VLM-001.
- **Acceptance:**
  - [ ] Speech pauses soundscape (unit test).
  - [ ] Ramp timing respected (manual check).
- **Test plan:** Unit; manual.
- **Sources:** Repo code (audio verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Help strings are catalog entries.

### VLM-003 Headphone safety ceiling

- **Parent / sub-features:** VLM-001.
- **What it does:** an optional volume ceiling caps output at a chosen percent of device volume for study sessions.
- **Rules and edge cases:**
  1. The ceiling applies to app sounds only; the screen states the OS may have its own limits.
  2. The ceiling is off by default.
  3. Exceeding attempts show a one-time notice per session, never a loop.
  4. The ceiling syncs per account.
  5. The setting links hearing-health information in help without medical claims.
- **Data:** Ceiling value in settings store.
- **API and events:** Audio module.
- **UI:** Ceiling slider.
- **Repo placement:** Settings; audio.
- **Dependencies:** HLP-001, VLM-001.
- **Acceptance:**
  - [ ] Output capped when set (manual check).
  - [ ] Notice once per session (unit test).
- **Test plan:** Manual; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### VLM-004 Audio focus and other apps

- **Parent / sub-features:** VLM-001.
- **What it does:** the app requests transient audio focus for card audio and yields to calls and navigation prompts immediately.
- **Rules and edge cases:**
  1. Yields pause and remember position for resumable audio.
  2. The behavior follows platform conventions per platform, stated in help with `proposal` marks where behavior varies.
  3. A permanent focus loss (another app takes over) stops playback cleanly.
  4. The app never requests focus for silent UI.
  5. Focus events appear in diagnostics (STG-005) for support.
- **Data:** Focus event logs.
- **API and events:** Audio module; platform bridge.
- **UI:** None visible.
- **Repo placement:** Global.
- **Dependencies:** STG-005, VLM-001.
- **Acceptance:**
  - [ ] Call yield pauses (manual check).
  - [ ] No focus request when silent (unit test).
- **Test plan:** Manual; unit.
- **Sources:** Repo code (audio verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Not locale-visible.

### VLM-005 Silent-switch and hardware behavior

- **Parent / sub-features:** VLM-001.
- **What it does:** the app respects the platform silent switch for UI sounds and soundscapes; explicit play actions (card audio, speech) follow platform media rules.
- **Rules and edge cases:**
  1. The settings screen explains the split per platform honestly.
  2. A play request under the silent switch shows the platform-standard behavior, never a workaround.
  3. Exam audio questions (ARE-359) state their audible requirement on the pre-start screen.
  4. The behavior needs no toggles; it is documented in help.
  5. Diagnostics record silent-switch state at playback for support.
- **Data:** None.
- **API and events:** Platform bridge.
- **UI:** Explanation screen.
- **Repo placement:** Settings; audio; help.
- **Dependencies:** ARE-359, HLP-001, VLM-001.
- **Acceptance:**
  - [ ] Explanation matches platform behavior (manual check).
  - [ ] Pre-start audible note present (UI test).
- **Test plan:** Manual; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
