# 46.05 Socratic voice tutor

Header: read on branch `docs/product-spec-1`, code read at `main`. Template: `../00-entry-template.md`. This file owns `/voice-tutor` and `/api/tutor/voice-session`: the four-rung ladder, grounding on a card or lesson, the offline fallback and the speech loop. Text tutoring in 21.04 and the generic tutor handlers are not repeated.

### MTC-501 The four-rung Socratic ladder and the generation guard

- **Parent / sub-features:** root of 46.05. Children: MTC-502 to MTC-504.
- **What it does:** `evaluateSocraticTurn` is the deterministic tutor. It never gives the answer on the first try. Rung 1 is a nudge, rung 2 a structural hint (first letter and character count), rung 3 a partial cloze of the answer and rung 4 reveals the target and asks why it is right. A hint request moves up one rung; otherwise the rung stays.
- **Rules and edge cases:**
  - 1. A hint request is a match of `hint, clue, stuck, don't know, no idea, just tell, give up, answer, help`, case-insensitive on word boundaries.
  - 2. An empty transcript is the start turn: it returns rung 1 and a prompt-focused opener with `revealedAnswer` false.
  - 3. Generation guard: if the next rung is 4 and `attemptCount` is 0, the reply asks for a prediction and returns rung 2.
  - 4. `nextRung` is capped at 4.
  - 5. Rung 2 uses the first letter upper-cased and the target length; rung 3 uses `buildAnswerCloze`, which keeps the first word's start and masks the rest.
  - 6. Because the word answer is a hint trigger, a student who says the answer is X escalates a rung.
- **Data:** no storage; types `SocraticCardContext`, `SocraticTurnOutput`.
- **API and events:** used by `POST /api/tutor/voice-session` (MTC-502).
- **UI:** the page shows four rung chips (Nudge, Hint, Worked Example, Full Solution) with the active and passed state.
- **Repo placement:** `packages/core/src/socratic-ladder.ts`, `packages/core/tests/socratic-ladder.test.ts`.
- **Dependencies:** 21.04 for the text tutor.
- **Acceptance:**
  - [ ] Rung 4 with `attemptCount` 0 returns rung 2 and `revealedAnswer` false.
  - [ ] Saying I give up at rung 3 with attempts returns rung 4 and reveals.
  - [ ] An empty transcript returns rung 1.
  - [ ] Rung 2 mentions the first letter and the length.
- **Test plan:** unit tests per rung, the guard and the hint words.
- **Sources:** `packages/core/src/socratic-ladder.ts`, `packages/core/tests/socratic-ladder.test.ts`; read.
- **Baseline:** [x] `packages/core/src/socratic-ladder.ts`.
- **Arabic and RTL:** the hint matcher is English only (`HINT_REGEX` in `socratic-ladder.ts` lists English words with `\b` boundaries), so an Arabic request for a hint never counts and the rung stays put. Rung 2 states the first character and `target.length`, which counts UTF-16 units, so Arabic diacritics add to the count. The rung 3 cloze slices by code unit and could separate a letter from its mark. The reply templates are English sentences around the Arabic target.

### MTC-502 POST and GET /api/tutor/voice-session

- **Parent / sub-features:** child of MTC-501.
- **What it does:** POST runs one tutor turn. It grounds the context on a card, a lesson or the typed topic, always computes the deterministic ladder turn, and then tries the configured AI provider for the spoken reply. If no provider is available it uses the ladder reply. GET lists the four rungs and the mode.
- **Rules and edge cases:**
  - 1. Body: `action` (start or turn, default turn), `topic` 1..300 characters, optional `cardId` and `lessonId`, `userTranscript` up to 2000, `currentRung` 1..4, `attemptCount` 0 or more and `history` up to 50 items of at most 4000 characters.
  - 2. Grounding order: card (front and back from card content, with fallbacks for basic and typein), then lesson (title as topic, objective as target), then the topic with a generic prompt.
  - 3. `nextRung` and `revealedAnswer` always come from the deterministic ladder, even when the AI writes the reply.
  - 4. The AI prompt carries the last 6 history items and asks for under 50 words with exactly one question; at rung 4 with at least one attempt it asks to reveal the answer, otherwise it forbids revealing.
  - 5. On any AI error the route falls back to the ladder reply and sets `usedAI` false (works without a provider).
  - 6. Response: `{ ok, spokenReply, nextRung, revealedAnswer, isHintRequest, usedAI, groundedCardId }`.
  - 7. A card id that does not exist falls through to the lesson or topic grounding with no error.
- **Data:** reads `cards` and `lessons`. No writes.
- **API and events:** `POST /api/tutor/voice-session`, `GET /api/tutor/voice-session`.
- **UI:** the page calls POST for start and for each turn.
- **Repo placement:** `apps/web/src/server/handlers/tutor/voice-session/route.ts`.
- **Dependencies:** MTC-501; the AI provider helper `requireAI`.
- **Acceptance:**
  - [ ] With no provider configured the reply equals the ladder reply and `usedAI` is false.
  - [ ] A body with `currentRung` 5 is rejected.
  - [ ] An unknown `cardId` returns a topic-grounded reply, not a 404.
  - [ ] History longer than 50 is rejected.
- **Test plan:** route tests with a stubbed provider that throws and one that returns text.
- **Sources:** `apps/web/src/server/handlers/tutor/voice-session/route.ts`; read.
- **Baseline:** [x] `apps/web/src/server/handlers/tutor/voice-session/route.ts`.
- **Arabic and RTL:** the AI prompt and system text are English and carry no language instruction, so the provider decides the reply language. The offline fallback is an English template with the Arabic target inside quotes. The route returns plain strings with no direction data, so direction is the page's job.

### MTC-503 Voice loop on /voice-tutor

- **Parent / sub-features:** child of MTC-501.
- **What it does:** The page runs a spoken conversation. The learner picks a topic (default Photosynthesis light reactions) or arrives with `?topic=` and `?cardId=`, optionally picks one of the first 50 cards from `/api/cards?limit=50`, starts a session and answers by microphone or by typed text. Replies are spoken with `speakText` unless sound is switched off.
- **Rules and edge cases:**
  - 1. The microphone listens once for up to 7000 ms through `listenForSpeech`; no result shows a warning toast suggesting the text box.
  - 2. A recognised transcript plays a success chime and is sent as a turn.
  - 3. `attemptCount` sent to the route is the number of user turns so far, including turns that were only hint requests.
  - 4. The Hint button sends a fixed sentence asking for a hint, so three presses reach rung 4 and reveal the answer after three attempts that contain no answer.
  - 5. Turn history sent to the route is the whole transcript; the route trims it.
  - 6. Stopping speech on unmount is handled; an error shows a toast and a warning haptic.
  - 7. Sending is blocked while a request is pending.
- **Data:** in-memory turns, rung, topic, selected card. Nothing is saved, so a closed page ends the session without a record.
- **API and events:** `POST /api/tutor/voice-session`; `GET /api/cards?limit=50`.
- **UI:** topic field, card picker, rung chips, transcript with timestamps, mic button, text box, mute toggle.
- **Repo placement:** `apps/web/app/voice-tutor/page.tsx`, `apps/web/src/lib/audio-engine.ts`.
- **Dependencies:** MTC-502.
- **Acceptance:**
  - [ ] Starting a session shows the first tutor turn and speaks it.
  - [ ] Three Hint presses reveal the answer.
  - [ ] No speech recognised shows the warning toast.
  - [ ] Turns appear with timestamps in order.
- **Test plan:** component test with mocked route and speech engine.
- **Sources:** `apps/web/app/voice-tutor/page.tsx`, `apps/web/src/lib/audio-engine.ts`; read.
- **Baseline:** [x] `apps/web/app/voice-tutor/page.tsx`.
- **Arabic and RTL:** `speakText` picks the voice language with `detectSpeechLang` (counts Arabic, Hebrew, Japanese, Chinese, Korean, Russian, Hindi and Latin characters; fallback en-US), so an Arabic reply is spoken in Arabic. `listenForSpeech` sets `recognition.lang` to 'en-US', so spoken Arabic is not recognised; an empty result skips the turn and the toast tells the learner to speak closer or use the text box. Transcript bubbles have no `dir` attribute: the user turn is a plain `<p>` and the tutor turn goes through `Markdown`, so alignment follows the page direction.

### MTC-504 AS-BUILT: the tutor never grades or schedules

- **Parent / sub-features:** gaps for 46.05.
- **What it does:** AS-BUILT: diverges from the review path. A voice tutor session does not change any card: no grade, no revlog row, no FSRS state, no mastery. It is practice only, and `revealedAnswer` is not recorded anywhere. A learner who reaches rung 4 on a card gets no later review for it.
- **Rules and edge cases:**
  - 1. No handler writes to `revlog` from this route.
  - 2. The hint trigger counts as an attempt in the page's `attemptCount`, so the generation guard (MTC-501) is weaker through the page than the ladder intends.
  - 3. AI replies are not checked for leaking the answer before rung 4; only the prompt asks the model not to.
  - 4. The exam simulator page references the tutor as a link, not as a graded step.
  - 5. Sessions are not listed or resumable.
- **Data:** proposal: a `tutor_sessions` row with topic, card id, final rung and revealed flag.
- **API and events:** proposal: reuse the review path with grade Again when rung 4 was reached; not built.
- **UI:** no UI change implied.
- **Repo placement:** `apps/web/src/server/handlers/tutor/voice-session/route.ts`, `apps/web/app/voice-tutor/page.tsx`, `packages/core/src/socratic-ladder.ts`.
- **Dependencies:** MTC-501 to MTC-503.
- **Acceptance:**
  - [ ] Reaching rung 4 on a card creates a record that the next review can read (target).
  - [ ] A Hint press does not count toward `attemptCount` (target).
  - [ ] An AI reply at rung 2 does not contain the target answer text (target).
- **Test plan:** route tests for the record; a leak test comparing the reply with the target below rung 4.
- **Sources:** `apps/web/src/server/handlers/tutor/voice-session/route.ts`, `apps/web/app/voice-tutor/page.tsx`; read.
- **Baseline:** [ ] none of the targets built.
- **Arabic and RTL:** nothing is graded, stored or scheduled here, so no Arabic normalisation (diacritics, tatweel, letter variants) can cause a wrong mark. The typed answer is only passed to the ladder and the AI as text.
