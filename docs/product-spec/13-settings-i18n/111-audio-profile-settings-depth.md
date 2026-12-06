# 13.111 Audio profile settings depth (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: EQZ-001, EQZ-002, EQZ-003, EQZ-004, EQZ-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### EQZ-001 Output device handling

- **Parent / sub-features:** SND-001.
- **What it does:** playback follows the OS audio route; the settings screen shows the current route and what happens on route change mid-playback.
- **Rules and edge cases:**
  1. Route changes pause playback per PLY-003 focus rules; resume behavior is a stated setting.
  2. The screen lists the current route as the OS reports it, no custom detection.
  3. Bluetooth disconnects pause immediately, stated.
  4. Exam audio follows the same rules; no exam-specific route behavior exists.
  5. Platform differences note per DEV-005 matrix.
- **Data:** Route state from OS.
- **API and events:** Audio module; OS audio APIs.
- **UI:** Route display.
- **Repo placement:** Settings; audio.
- **Dependencies:** ARE-444, DEV-005, PLY-003, SND-001.
- **Acceptance:**
  - [ ] Pause on disconnect (integration test where supported).
  - [ ] Route display accurate (UI test).
- **Test plan:** Integration; UI.
- **Sources:** Repo code (audio verified); OS documentation.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### EQZ-002 Volume mixing policy

- **Parent / sub-features:** SND-001.
- **What it does:** the app mixes its own sounds (effects, speech, soundscapes) against media volume with per-channel levels.
- **Rules and edge cases:**
  1. Channels (effects, speech, soundscape) show independent sliders with previews.
  2. The policy states the app never touches OS volume keys' behavior.
  3. Soundscape level relative to speech shows as a ratio with an example.
  4. Levels sync per account.
  5. Quiet hours (SND-004) override all channels, stated on the screen.
- **Data:** Channel levels in settings store.
- **API and events:** Audio module; focus-soundscape.
- **UI:** Mixer screen.
- **Repo placement:** Settings; audio.
- **Dependencies:** FCS-001, PLY-001, SND-004.
- **Acceptance:**
  - [ ] Per-channel levels apply (unit test).
  - [ ] Quiet hours override (unit test).
- **Test plan:** Unit.
- **Sources:** Repo code (audio, focus-soundscape verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### EQZ-003 Speech clarity options

- **Parent / sub-features:** EQZ-002.
- **What it does:** speech playback offers clarity options: slower-on-first-play for new cards, emphasis pauses between segments, per language.
- **Rules and edge cases:**
  1. Options are per language, listed under the language's settings row (LNG block).
  2. Slower-on-first-play states its factor (0.8x default `proposal`) and applies only to first play per card.
  3. Options compose with global speed (PLY-001); the multiplicative result shows.
  4. Screen-reader users get the same content through the reader, not duplicated speech, stated.
  5. Options sync per account.
- **Data:** Clarity prefs per language.
- **API and events:** Speech module; audio module.
- **UI:** Clarity options.
- **Repo placement:** Settings; language; audio.
- **Dependencies:** ACC-002, LNG-001, PLY-001.
- **Acceptance:**
  - [ ] First-play factor applies (unit test).
  - [ ] Composition math shown (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (speech verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic options tested with vocalized fixtures.

### EQZ-004 Sound effect set choice

- **Parent / sub-features:** SND-002.
- **What it does:** interface sounds offer alternate sets (default, minimal, none) with per-event audition.
- **Rules and edge cases:**
  1. The minimal set lists which events keep sound (completion, errors) and which drop.
  2. Audition plays at the effects channel level (EQZ-002).
  3. The choice applies immediately, including to in-progress sessions.
  4. Sets ship bundled; no downloads exist.
  5. The picker shows in settings and in the first-run sound prompt where that prompt exists (ONB lane boundary noted).
- **Data:** Sound set pref.
- **API and events:** Audio module.
- **UI:** Sound set picker.
- **Repo placement:** Settings; audio.
- **Dependencies:** EQZ-002, SND-002.
- **Acceptance:**
  - [ ] Immediate application (UI test).
  - [ ] Minimal set matches list (unit test).
- **Test plan:** UI; unit.
- **Sources:** Repo code (audio verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### EQZ-005 Audio session etiquette

- **Parent / sub-features:** EQZ-001.
- **What it does:** the app's audio session policy (duck others or not, mix-with-others or not) is documented and configurable within platform limits.
- **Rules and edge cases:**
  1. The policy screen states the platform defaults and the app's choices per platform.
  2. Ducking behavior during focus soundscapes lists explicitly (verified focus-soundscape behavior).
  3. Recording (ARE-446) always excludes other-app audio; stated.
  4. Changes apply to new audio sessions; the screen says current sessions keep their policy until done.
  5. Platform limits list where a platform does not expose a control.
- **Data:** Session policy prefs.
- **API and events:** Audio module; OS audio APIs.
- **UI:** Session policy screen.
- **Repo placement:** Settings; audio; advanced.
- **Dependencies:** ARE-446, EQZ-001, FCS-001.
- **Acceptance:**
  - [ ] Policy documented matches behavior (manual pass).
  - [ ] Recording exclusivity (unit test).
- **Test plan:** Manual; unit.
- **Sources:** Repo code (audio, focus-soundscape verified); OS documentation.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
