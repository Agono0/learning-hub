# 10.30 Hands-free audio review

Header: repo read at branch head `dd8654fe` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns reviewing without looking at the screen: a session where the card is read aloud, the learner answers by voice or a simple control, and the rating is spoken or tapped. Text to speech on cards is `14-tts-and-card-stats.md` (TTS entries); the review session is `04-review-session-and-card-state.md` (SES-001 to SES-010); confidence capture is SES-010.

Read in the tree before writing:

- `packages/db/src/schema.ts` `revlog` holds `rating` 1 to 4, `confidence` and `timeMs`; a voice rating writes the same row shape as a tapped one, so no schema change is needed for grading.
- `14-tts-and-card-stats.md` owns the speech pipeline and its voices; this file owns the session flow built on it, and states only what that pipeline does not.
- No audio-mode flag exists on any table, so the session-mode rows here are `[ ]` new.

### HFR-001 A hands-free session is a real session, with the same due queue and the same log

- **Parent / sub-features:** root of 10.30. Children HFR-002 (answering by voice), HFR-003 (the honesty rules).
- **What it does:** The owner can start a hands-free mode for any session; cards are read aloud, answers are taken by voice or one-button controls, and every grade lands in `revlog` exactly as a normal session's would.
- **Rules and edge cases:**
  - 1. The due queue is the same SES-001 build; hands-free changes how a card is presented and graded, never which cards are due.
  - 2. Each grade writes an ordinary `revlog` row with `rating`, `timeMs` measured from the end of the prompt to the answer, and a session marker that the mode was hands-free, so the stats can separate the modes.
  - 3. The session can be paused and resumed with the same rules as SES-007, and switching between hands-free and visual mid-session is allowed without losing the queue position.
  - 4. A card that cannot be read aloud sensibly, such as one that is only an image occlusion (CRD-005), is skipped with a spoken reason and stays due, never auto-graded.
  - 5. The session works with the screen off and with the app's audio continuing in the background, subject to the platform's rules; when the platform kills the audio, the session pauses and says so on return.
  - 6. The mode announces what it is doing in short prompts only: the card, the answer reveal, and the rating request; it never reads menus or statistics aloud unless asked.
  - 7. A test runs a hands-free session and asserts the `revlog` rows are identical in shape to a visual session's, with the mode marker present.
  - 8. A test queues an occlusion-only card and asserts it is skipped with a reason and remains due.
  - 9. A test kills the audio session and asserts the resume position is kept.
- **Data:** `revlog` gains a session-mode marker (`new` column), migration number placeholder.
- **API and events:** the review handlers gain a mode field (`apps/web/src/server/handlers/review/`). Events `review.session.started` carries the mode.
- **UI:** the mode toggle at session start and the spoken prompts.
- **Repo placement:** core `packages/core/src/review/hands-free.ts` (`new`), tests (`new`).
- **Dependencies:** SES-001, SES-003, SES-007, CRD-005.
- **Acceptance:**
  - [ ] The due queue is identical to a visual session.
  - [ ] Every grade is an ordinary `revlog` row with a mode marker.
  - [ ] Pause, resume and mid-session mode switching keep the queue position.
  - [ ] Unspeakable cards are skipped with a reason and stay due.
  - [ ] The session survives the screen turning off.
- **Test plan:** a log-shape test; a skip test; a resume test; a mode-switch test.
- **Sources:** `packages/db/src/schema.ts` read for the `revlog` row shape.
- **Baseline:** `[ ]` no audio mode exists; the TTS pipeline exists and is reused.
- **Arabic and RTL:** Prompts are spoken in the card's language; the mode toggle is translated.

### HFR-002 A spoken answer is graded by the learner, never guessed by the app

- **Parent / sub-features:** HFR-001. Children HFR-002.1 (the flow), HFR-002.2 (mishearing).
- **What it does:** The learner hears the card, thinks or says the answer, hears the correct answer, and then states or taps their own rating; the app never transcribes the answer and grades it for them.
- **Rules and edge cases:**
  - 1. The flow is: read the prompt, wait for the learner's signal, read the correct answer, ask for a rating. The learner's own answer is never machine-graded, because a transcription error would write a wrong `revlog` row, and the log is the truth the scheduler trusts.
  - 2. The rating is taken as a spoken word for each of the four ratings (SES-003), or as a tap pattern on one button, and the recognized word is repeated back before it is written.
  - 3. An unrecognized rating word is asked again once, then the session falls back to the button, and the card is never auto-rated; a failed recognition writes nothing.
  - 4. Confidence capture (SES-010) works by voice with the same repeat-back rule, and skipping it by voice is one word.
  - 5. Earphone controls map to the flow: one press to reveal, then presses for ratings, and the mapping is stated on the mode's start screen.
  - 6. The wait for the learner's signal has no timeout that would auto-reveal; a silent learner pauses the flow, and a spoken or tapped continue resumes it.
  - 7. A test grades a card by voice and asserts the rating written is the repeated-back one.
  - 8. A test fails recognition twice and asserts nothing is written and the button fallback is offered.
  - 9. A test leaves the session silent and asserts no reveal and no grade happen on their own.
- **Data:** none beyond HFR-001.
- **API and events:** part of the review handlers. No new events.
- **UI:** the mode start screen with the control mapping.
- **Repo placement:** core `packages/core/src/review/hands-free.ts` (`new`), tests (`new`).
- **Dependencies:** HFR-001, SES-003, SES-010.
- **Acceptance:**
  - [ ] The learner grades themselves; the app never transcribes-to-grade.
  - [ ] Every recognized rating is repeated back before it is written.
  - [ ] Failed recognition writes nothing and falls back to the button.
  - [ ] No timeout ever reveals or grades on its own.
- **Test plan:** a repeat-back test; a double-failure test; a silence test; a confidence test.
- **Sources:** our design; the self-grading rule follows from `revlog` being the scheduler's source of truth.
- **Baseline:** `[ ]` no voice grading exists.
- **Arabic and RTL:** Rating words are recognized in the session's language, Arabic included.

### HFR-003 Hands-free numbers are reported as their own line, never merged silently

- **Parent / sub-features:** HFR-001. Children HFR-003.1 (the stats line), HFR-003.2 (the time rule).
- **What it does:** Session statistics separate hands-free grades from visual ones, and the per-card time from a hands-free grade is marked, because audio prompts make the clock mean something different.
- **Rules and edge cases:**
  - 1. The session summary (SES-008) shows the hands-free count and accuracy as their own line whenever a session mixed modes, rather than folding them into one number.
  - 2. `timeMs` from a hands-free grade includes the spoken prompt, so any per-card average that mixes modes says so, and the pure-visual average stays computable.
  - 3. Forecast and readiness inputs (RDY entries) use the ratings from both modes equally, because a grade is a grade, but the report notes when a large share of recent grades was hands-free, since the recall being measured is aural.
  - 4. The mode marker on `revlog` rows is exportable with the rest of the history (21-review-history-export), so an outside analysis can separate the modes too.
  - 5. A test runs a mixed session and asserts the summary shows both lines with correct counts.
  - 6. A test asserts the mixed-mode time average carries its note and the visual-only average is still available.
  - 7. A test exports the history and asserts the mode marker is present on hands-free rows.
- **Data:** the mode marker (HFR-001).
- **API and events:** the stats and export surfaces. No new events.
- **UI:** the summary lines and the readiness note.
- **Repo placement:** core `packages/core/src/review/hands-free.ts` (`new`), tests (`new`).
- **Dependencies:** HFR-001, SES-008, RDY-001.
- **Acceptance:**
  - [ ] Mixed sessions report each mode on its own line.
  - [ ] Mixed time averages say so; the visual-only average stays available.
  - [ ] Readiness notes a heavily aural history.
  - [ ] The marker exports with the history.
- **Test plan:** a mixed-summary test; a time-average test; an export test.
- **Sources:** our design.
- **Baseline:** `[ ]` no mode separation exists.
- **Arabic and RTL:** The summary lines are translated; the note is translated.
