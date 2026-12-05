# 46.05 Socratic voice tutor

**Status:** reachable - `apps/web/app/voice-tutor/page.tsx` exists and the import graph reaches it; `packages/core/tests/socratic-ladder.test.ts` imports it; not driven in a browser.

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
  - [x] Rung 4 with `attemptCount` 0 returns rung 2 and `revealedAnswer` false.
  - [ ] Saying I give up at rung 3 with attempts returns rung 4 and reveals. (The English case is not tested on its own; the Arabic case, استسلم at rung 3, is in `socratic-ladder.test.ts`.)
  - [x] An empty transcript returns rung 1.
  - [x] Rung 2 mentions the first letter and the length.
- **Test plan:** unit tests per rung, the guard and the hint words, including Arabic help requests and Arabic grapheme counts (`packages/core/tests/socratic-ladder.test.ts`).
- **Sources:** `packages/core/src/socratic-ladder.ts`, `packages/core/tests/socratic-ladder.test.ts`; read.
- **Baseline:** [x] `packages/core/src/socratic-ladder.ts`.
- **Arabic and RTL:** the hint matcher now also matches the Arabic help words (hint, help, stuck, I don't know, no idea, tell me, give up, the answer word) after removing harakat and tatweel and folding alef forms; `isHintRequestText` uses both lists. Rung 2 counts and names the first character by grapheme, so Arabic harakat do not inflate the length, and the rung 3 cloze splits by grapheme so a letter keeps its marks. The reply templates are English sentences around the Arabic target, and the word list has not had a native-speaker review yet.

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

### MTC-504 the tutor never grades, and it now records the practice

- **Parent / sub-features:** gaps for 46.05.
- **What it does:** a voice tutor session is practice, never a review. It does not grade a card, does not
  write a revlog row and does not move FSRS state, so reaching rung 4 never schedules the card. What it now
  does leave behind is its own record: `tutor_practice_sessions` holds one row per session with the rung it
  ended on, whether the answer was revealed, the attempts and turns, and the card or the topic it was about,
  so the next review of that card can see that the learner was walked to the answer here. The record is not
  a grade and the review path does not reschedule from it.
- **Rules and edge cases:**
  - 1. No handler writes to `revlog` from this route, and the practice table has no column that could: no
       grade, no FSRS field, no revlog reference. A source-level test fails if the route grows a grading import.
  - 2. The rung only moves forward inside a session, and the attempt count stored is the highest the client
       has reported, so a client that resets its counter cannot un-count an attempt the server already saw.
  - 3. A session closes (`completedAt`) at the first turn that reveals the answer, and a reveal claimed below
       rung 4 is ignored.
  - 4. `card_id` is nullable and has no foreign key: the tutor runs on a typed topic with no card, and
       deleting a card must not delete the record of having practised it. Sessions with no card are grouped by
       the normalized topic key, which strips case, extra space, Arabic diacritics and tatweel.
  - 5. The table is `tutor_practice_sessions`, never `tutor_sessions`: that name is lane L9's human tutoring
       bookings (migration 143, SOC-1104), which is a scheduled meeting between two people and unrelated to this.
  - 6. A session id that is not the caller's opens a new session instead of failing a turn, so a stale id
       after a reinstall cannot break tutoring.
  - 7. AI replies are still not checked for leaking the answer before rung 4; only the prompt asks the model
       not to. Open.
  - 8. Sessions are listed and readable per card, but not resumable: reopening the page starts a new session.
- **Data:** `tutor_practice_sessions` (migration 333): `owner_id` from the verified principal, nullable
  `card_id`, `topic_key`, `topic`, `final_rung`, `revealed_answer`, `attempt_count`, `turn_count`,
  `started_at`, `last_turn_at`, `completed_at`. Device-local, on the sync skip list.
- **API and events:** `POST /api/tutor/voice-session` opens a session on `action: 'start'` and folds every
  later turn into the session named by `sessionId`, returning it; `GET /api/tutor/voice-session?cardId=` reads
  one card's practice history for the owner. Both call `requirePrincipal` first with capability
  `tutor.practice`, and the owner is the verified session's actor id, never a body or query field.
- **UI:** `/voice-tutor` keeps the session id the start call returns and sends it with every turn, so one
  conversation is one row. No new screen.
- **Repo placement:** `packages/core/src/tutor-practice/session-record.ts`,
  `packages/db/src/migrations/333-tutor-practice-sessions.ts`, `packages/db/src/repos/tutor-practice-sessions.ts`,
  `apps/web/src/server/handlers/tutor/voice-session/route.ts`, `apps/web/app/voice-tutor/page.tsx`.
- **Dependencies:** MTC-501 to MTC-503.
- **Acceptance:**
  - [x] Reaching rung 4 on a card creates a record that the next review can read, and the card's FSRS state
        and the revlog are unchanged by it.
  - [x] A Hint press does not count toward `attemptCount` (the page sends the ladder's own count).
  - [ ] An AI reply at rung 2 does not contain the target answer text (open).
- **Test plan:** core unit tests for the rung, reveal, attempt and topic-key rules; db tests for owner
  scoping, the reveal read and the missing foreign key; route tests for the anonymous refusal, the recorded
  session, the reveal, the untouched card and the source-level grading guard.
- **Sources:** `packages/core/src/tutor-practice/session-record.ts`,
  `packages/db/src/repos/tutor-practice-sessions.ts`,
  `apps/web/src/server/handlers/tutor/voice-session/route.ts`; read.
- **Baseline:** [x] `packages/core/src/tutor-practice/session-record.ts`,
  `packages/db/src/repos/tutor-practice-sessions.ts`,
  `apps/web/src/server/handlers/tutor/voice-session/route.ts`; [ ] the AI leak check (rule 7).
- **Arabic and RTL:** the stored `topic` keeps the learner's own words, including diacritics; only the key
  strips them, so display never loses the learner's spelling. Nothing here grades or schedules, so no Arabic
  normalization can cause a wrong mark. The rung templates and the AI prompt are still English (MTC-501,
  MTC-502).
