# 13.46 Audio playback settings (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: SND-001, SND-002, SND-003, SND-004. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### SND-001 Default playback speed

- **Parent / sub-features:** FCS-004.
- **What it does:** the user sets the default speed for card audio and TTS: 1.0 (default) through 2.0 in steps.
- **Rules and edge cases:**
  1. The default applies per surface (cards, exam oral review, commute mode) with per-surface overrides remembered.
  2. Speed persists per device.
  3. TTS speed composes with the TWF-007 voice settings.
  4. Speed controls meet ACC-023 target sizes.
- **Data:** Speed values per device.
- **API and events:** Local store.
- **UI:** Speed picker.
- **Repo placement:** Audio module; settings.
- **Dependencies:** ACC-023, FCS-004, TWF-007.
- **Acceptance:**
  - [ ] A card plays at the configured default (manual check).
- **Test plan:** Manual; unit (state).
- **Sources:** Repo code (modules verified).
- **Baseline:** [ ] settings surface not built.
- **Arabic and RTL:** Arabic TTS respects the voice settings (TWF-007).

### SND-002 Auto-play card audio

- **Parent / sub-features:** EDT-005.
- **What it does:** where a card has audio, the user picks: never auto-play (default, per EDT-005), play front audio on reveal, or play both sides in sequence.
- **Rules and edge cases:**
  1. This is the only place auto-play can enable, and it never applies on metered connections (DGN-003) unless the user confirms per session.
  2. Sequence mode pauses between sides by 1 second (`proposal`).
  3. The setting is per device.
  4. Exam questions never auto-play (ARE-121).
- **Data:** Auto-play preference.
- **API and events:** Local store.
- **UI:** Auto-play picker.
- **Repo placement:** Audio module; review flow; settings.
- **Dependencies:** ARE-121, DGN-003, EDT-005, SND-001.
- **Acceptance:**
  - [ ] Metered connections suppress auto-play (unit test).
- **Test plan:** Unit; manual.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** No Arabic-specific behavior.

### SND-003 Commute mode sessions

- **Parent / sub-features:** ARE-180.
- **What it does:** the hands-free voice session (verified `audio_sessions` table) gets settings: session length, pool scope, and pause phrases.
- **Rules and edge cases:**
  1. Length choices: 10, 20, 30 minutes or until pool ends.
  2. Scope: all due, a deck, or an exam profile pool (ARE-180).
  3. Pause phrase uses the platform speech layer (`isSpeechAvailable` verified); without speech, pause is touch-only and the setting says so.
  4. Sessions log to the verified table with their scope.
- **Data:** Session settings per device.
- **API and events:** Audio routes (existing concept).
- **UI:** Commute settings.
- **Repo placement:** Audio module; settings.
- **Dependencies:** ARE-180, SND-001.
- **Acceptance:**
  - [ ] A session logs with its scope fields (unit test).
- **Test plan:** Unit; manual.
- **Sources:** Repo code (verified table and speech helper).
- **Baseline:** [~] sessions exist; [ ] settings surface.
- **Arabic and RTL:** Spoken prompts use the Arabic voice setting (TWF-007).

### SND-004 Recording quality for voice answers

- **Parent / sub-features:** ARE-178.
- **What it does:** the user picks recording quality for oral answers: standard (default, smaller files) or high.
- **Rules and edge cases:**
  1. The screen states the size difference per recorded minute in FMT-005 units.
  2. The choice applies to new recordings only.
  3. Retention and deletion follow ARE-178 regardless of quality.
  4. Low-storage devices (DGN-005) suggest standard with the reason shown.
- **Data:** Quality preference per device.
- **API and events:** Media pipeline.
- **UI:** Recording quality picker.
- **Repo placement:** Audio module; settings.
- **Dependencies:** ARE-178, DGN-005, FMT-005.
- **Acceptance:**
  - [ ] New recordings use the configured quality (unit test).
- **Test plan:** Unit; manual.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
