# 18.45 Read aloud in the reader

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
- **What it does:** Tests for queueing, highlighting and language switch.
- **Rules and edge cases:**
  1. Fake speech engine.
  2. Event order checks.
  3. Pause and resume.
  4. Language switch cases.
  5. CI run.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/readaloud/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** ECH-001
- **Acceptance:**
  - [ ] Fake engine used.
  - [ ] Cases pass.
- **Test plan:** CI.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
