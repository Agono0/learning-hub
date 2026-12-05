# 18.45 Read aloud in the reader

**Status:** reachable - `packages/core/src/ingest.ts` exists and the import graph reaches it; `packages/core/tests/ingest.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover system speech read aloud with highlighting and controls. No paid voices. Core reading is 18.4.

### ECH-001 Read aloud with system voices

- **Parent / sub-features:** ECH-000 read aloud. Children ECH-002 to ECH-008.
- **What it does:** The reader speaks text with the platform voices.
- **Rules and edge cases:**
  1. No paid voices.
  2. Voice list from the system.
  3. Language picked per document.
  4. Play, pause, skip by sentence.
  5. Works offline when the voice is installed.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/readaloud/basic.ts` (new), tests `packages/core/tests/basic.test.ts` (new)
- **Dependencies:** VOX-001
- **Acceptance:**
  - [ ] Plays and pauses.
  - [ ] Offline with an installed voice.
- **Test plan:** Manual on three systems.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### ECH-002 Sentence highlighting while reading

- **Parent / sub-features:** ECH-001.
- **What it does:** The spoken sentence is highlighted and kept in view.
- **Rules and edge cases:**
  1. Highlight follows speech.
  2. Scroll follows.
  3. Color from theme.
  4. Off option.
  5. Does not alter saved highlights.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/readaloud/highlight.ts` (new), tests `packages/core/tests/highlight.test.ts` (new)
- **Dependencies:** ECH-001
- **Acceptance:**
  - [ ] Highlight follows.
  - [ ] Saved highlights unchanged.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### ECH-003 Speed and pause controls

- **Parent / sub-features:** ECH-001.
- **What it does:** Speed from 0.5 to 3x with step buttons and keyboard.
- **Rules and edge cases:**
  1. Saved per voice.
  2. Pause on headphone unplug.
  3. Resume at the sentence.
  4. Media keys work.
  5. Lock screen controls on mobile.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/readaloud/speed.ts` (new), tests `packages/core/tests/speed.test.ts` (new)
- **Dependencies:** ECH-001
- **Acceptance:**
  - [ ] Range enforced.
  - [ ] Resume at sentence.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### ECH-004 Skip rules for headers, footnotes and code

- **Parent / sub-features:** ECH-001.
- **What it does:** Settings skip page headers, footnotes or code blocks.
- **Rules and edge cases:**
  1. Defaults skip page headers.
  2. Footnotes at end option.
  3. Code read as the word code block.
  4. Tables read by row.
  5. Math read from text if present.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/readaloud/skip.ts` (new), tests `packages/core/tests/skip.test.ts` (new)
- **Dependencies:** ECH-001
- **Acceptance:**
  - [ ] Headers skipped.
  - [ ] Code summarized.
- **Test plan:** Fixture.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### ECH-005 Mixed Arabic and English reading

- **Parent / sub-features:** ECH-001.
- **What it does:** Language switches inside a page use the matching voice.
- **Rules and edge cases:**
  1. Detect by script.
  2. Voice per language.
  3. Numbers read in the surrounding language.
  4. Missing voice named in a message.
  5. Test with mixed paragraph.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/readaloud/mixed.ts` (new), tests `packages/core/tests/mixed.test.ts` (new)
- **Dependencies:** ECH-001
- **Acceptance:**
  - [ ] Switch works.
  - [ ] Missing voice named.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### ECH-006 Read aloud sleep timer

- **Parent / sub-features:** ECH-001.
- **What it does:** Reading stops after a set time or at chapter end.
- **Rules and edge cases:**
  1. Options 10, 20, 30 minutes and chapter.
  2. Fade out is optional.
  3. Position saved.
  4. Announced.
  5. Cancel anytime.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/readaloud/timer.ts` (new), tests `packages/core/tests/timer.test.ts` (new)
- **Dependencies:** ECH-001
- **Acceptance:**
  - [ ] Stops on time.
  - [ ] Position saved.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### ECH-007 Read aloud in the background

- **Parent / sub-features:** ECH-001.
- **What it does:** Playback continues with the screen off where the system allows.
- **Rules and edge cases:**
  1. Audio session set.
  2. Interruptions pause.
  3. Resume rules.
  4. Battery note.
  5. Not on platforms that forbid it.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/readaloud/bg.ts` (new), tests `packages/core/tests/bg.test.ts` (new)
- **Dependencies:** ECH-001
- **Acceptance:**
  - [ ] Continues screen off.
  - [ ] Pauses on call.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### ECH-008 Read aloud tests

- **Parent / sub-features:** ECH-001.
- **What it does:** Named tests for read aloud queueing, highlight order, pause and resume, and language switching with a fake speech engine.
- **Rules and edge cases:**
  1. Fake engine implements `speak(utterance)`, `pause`, `resume`, `cancel` and records events `{type, index, atMs}`; no real speech is used.
  2. Case: a text of 3 sentences queues 3 utterances in order; events are start0, end0, start1, end1, start2, end2.
  3. Case: the highlighted range always equals the sentence of the last `start` event; after `end2` the highlight is cleared.
  4. Case: pause after start1 gives pause event; resume continues with the same sentence 1, not a restart of sentence 0.
  5. Case: skip next during sentence 0 cancels it and starts sentence 1; skip back during sentence 1 starts sentence 0.
  6. Case: a document tagged `ar` uses the first system voice with language `ar` and a document tagged `en` the first `en` voice; if no voice for the language exists the state is `no_voice` with a message and nothing is spoken.
  7. Case: a sentence that mixes Arabic and English is split by script run only when the engine reports a different language voice (proposal); otherwise it is spoken by one voice.
  8. Case: with no network a installed voice still speaks, and a not installed voice gives `voice_not_installed` instead of a silent failure.
- **Data:** Fixtures: 3 sentence text, an Arabic text, a mixed text, a voice list with en and ar voices and one with ar missing.
- **API and events:** Functions under test: `createReadAloud(engine, voices)`, `play`, `pause`, `resume`, `skip(+1|-1)`, `pickVoice(lang, voices)`.
- **UI:** Render tests: the Play button label toggles Play and Pause; the current sentence is highlighted with an outline, not color alone.
- **Repo placement:** `packages/core/src/readaloud/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** ECH-001
- **Acceptance:**
  - [ ] Event order for 3 sentences is the listed 6 events.
  - [ ] Resume continues sentence 1.
  - [ ] Skip next and back start the right sentence.
  - [ ] A missing ar voice gives `no_voice` and no speech call.
  - [ ] The highlight clears after the last end event.
- **Test plan:** Vitest `packages/core/tests/read-aloud.test.ts`: `three_sentences_six_events_in_order`, `highlight_follows_start_events`, `pause_resume_same_sentence`, `skip_next_cancels_current`, `skip_back_restarts_previous`, `ar_voice_picked_for_ar_doc`, `no_ar_voice_gives_no_voice`, `uninstalled_voice_reports_error`, `highlight_cleared_after_end`.
- **Sources:** our design
- **Baseline:** `[ ]` read aloud code does not exist; document text and sentence splitting would build on `packages/core/src/ingest.ts` (read).
- **Arabic and RTL:** no direction-specific behavior.
