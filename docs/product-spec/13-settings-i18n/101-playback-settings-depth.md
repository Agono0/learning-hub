# 13.101 Playback settings depth (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: PLY-001, PLY-002, PLY-003, PLY-004, PLY-005. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### PLY-001 Global playback speed

- **Parent / sub-features:** SND-001.
- **What it does:** one default playback speed (0.5x to 2x in 0.05 steps) with per-surface overrides for study, dictation and exams.
- **Rules and edge cases:**
  1. The default applies to new surfaces; overrides stay per surface class, listed in settings.
  2. Exam audio honors exam-set caps first (ARE-444); the learner's speed applies within what the exam allows.
  3. Speed changes apply to the currently playing item without restart.
  4. The setting syncs per account; per-surface overrides sync too.
  5. The picker previews with a sample sentence in the current locale.
- **Data:** Playback prefs in settings store.
- **API and events:** Audio module.
- **UI:** Speed picker.
- **Repo placement:** Settings; audio.
- **Dependencies:** ARE-444, MED-001, SND-001.
- **Acceptance:**
  - [ ] Live speed change (UI test).
  - [ ] Exam cap wins (unit test).
- **Test plan:** UI; unit.
- **Sources:** Repo code (audio verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Preview sample renders in Arabic when locale is Arabic.

### PLY-002 Voice selection per language

- **Parent / sub-features:** PLY-001.
- **What it does:** each study language picks its speech voice from the platform's available voices, with sample playback.
- **Rules and edge cases:**
  1. The list shows only voices the platform reports for that language (verified speech module isSpeechAvailable).
  2. Missing-voice languages say so and fall back to recorded audio where cards carry it.
  3. Voice choice shows in the language's settings row (LNG block).
  4. Samples play a fixed sentence so voices compare fairly.
  5. The choice syncs per account.
- **Data:** Voice prefs per language.
- **API and events:** Speech module.
- **UI:** Voice picker.
- **Repo placement:** Settings; language; audio.
- **Dependencies:** LNG-001, PLY-001, SND-002.
- **Acceptance:**
  - [ ] Voice list matches platform report (unit test).
  - [ ] Fallback stated (UI test).
- **Test plan:** Unit; UI.
- **Sources:** Repo code (speech verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Arabic voice coverage stated honestly per platform.

### PLY-003 Auto-play rules

- **Parent / sub-features:** PLY-001.
- **What it does:** study surfaces configure when audio auto-plays: on card flip, on reveal, or never, per surface class.
- **Rules and edge cases:**
  1. Defaults are conservative: never in exams, on reveal in study, stated per surface.
  2. Auto-play pauses when the OS audio focus leaves (calls, other apps), and resumes per setting.
  3. The setting states that auto-play never fires in quiet mode (SND-004).
  4. Per-deck overrides exist for language decks with heavy audio.
  5. The rules list renders as a table in settings with per-class toggles.
- **Data:** Auto-play prefs per surface class.
- **API and events:** Audio module.
- **UI:** Auto-play table.
- **Repo placement:** Settings; audio; study.
- **Dependencies:** PLY-001, SND-004.
- **Acceptance:**
  - [ ] Per-class behavior (UI test).
  - [ ] Focus pause honored (integration test where supported).
- **Test plan:** UI; integration.
- **Sources:** Repo code (audio verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### PLY-004 Replay and loop controls

- **Parent / sub-features:** PLY-001.
- **What it does:** study cards offer loop modes (none, once, loop-until-advance) and a replay shortcut on the study surface.
- **Rules and edge cases:**
  1. The replay shortcut appears in the keyboard list (KBD-004).
  2. Loop state resets per card unless the learner pins it, stated in the UI.
  3. Loop counts show in session stats as plays, distinct from reviews.
  4. Replay in exams counts against exam replay caps (ARE-444) and shows the counter.
  5. Controls honor reduced-motion by avoiding animated state changes.
- **Data:** Loop prefs per surface.
- **API and events:** Audio module.
- **UI:** Loop controls.
- **Repo placement:** Study surfaces; settings; audio.
- **Dependencies:** ACC-004, ARE-444, KBD-004, PLY-003.
- **Acceptance:**
  - [ ] Loop resets per card (unit test).
  - [ ] Exam counter decrements (handler test).
- **Test plan:** Unit; handler.
- **Sources:** Repo code (audio verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### PLY-005 Playback error handling

- **Parent / sub-features:** PLY-001.
- **What it does:** playback failures (missing file, decode error, voice unavailable) show inline with the cause class and a recovery action.
- **Rules and edge cases:**
  1. Missing media offers re-download where a source exists, or reports the gap honestly.
  2. Voice-unavailable falls back per PLY-002 and says it did.
  3. Decode errors log to diagnostics (DVO-002) with the media id only, no content.
  4. Failures never block study progress; the card remains usable without audio.
  5. Repeated failures on one source surface a single grouped notice, not per-card spam.
- **Data:** Playback error log rows.
- **API and events:** Audio module; speech module.
- **UI:** Inline error states.
- **Repo placement:** Study surfaces.
- **Dependencies:** DVO-002, MED-001, PLY-002.
- **Acceptance:**
  - [ ] Card usable without audio (UI test).
  - [ ] Grouped notice (unit test).
- **Test plan:** UI; unit.
- **Sources:** Repo code (audio, speech verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.
