# 46.04 Hands-free commute audio

**Status:** reachable - `apps/web/app/audio-commute/page.tsx` exists and the import graph reaches it; `apps/web/tests/speech-command.test.ts` imports it; not driven in a browser.

Header: read on branch `docs/product-spec-1`, code read at `main`. Template: `../00-entry-template.md`. This file owns `/audio-commute`: the due-card cue feed, the silent recall pause, the hands-free grading inputs, binaural beats and the digest script route. Audio playback settings are 13.46 and TMR is 46.03.

### MTC-401 Commute cue feed: GET /api/audio/circadian/commute

- **Parent / sub-features:** root of 46.04. Children: MTC-402 to MTC-406.
- **What it does:** GET returns due cards as spoken cues for walking or commuting. Each cue has the card id, the text to show, a `spokenPrompt` where cloze blanks are read as the word blank, the answer, the deck name and a `pauseMs`. The response also carries the chosen binaural preset.
- **Rules and edge cases:**
  - 1. Query: `deckId` positive integer optional, `limit` 1..100 default 15, `binaural` one of `gamma_40hz`, `alpha_10hz`, `delta_2hz`, `none` default `gamma_40hz`.
  - 2. `getDueCardsForAudio` selects cards with `due <= now` that are not suspended, optionally in one deck, with its own limit clamp of 1..200.
  - 3. A card whose front text is empty after extraction is skipped, so the cue count can be lower than the limit.
  - 4. `spokenFront` replaces runs of three or more underscores with the spoken blank word.
  - 5. `pauseMs` is computed from the card's stability only; the prior latency argument of the core function is not passed.
  - 6. The page requests `limit` 12 and sets `staleTime` to infinity, so cues are fetched once per round.
- **Data:** reads `cards`, `decks`. No write.
- **API and events:** `GET /api/audio/circadian/commute?deckId=&limit=&binaural=`.
- **UI:** `/audio-commute` loads cues on mount; a round ends when the last card is graded.
- **Repo placement:** `apps/web/src/server/handlers/audio/circadian/commute/route.ts`, `packages/db/src/repos/audio.ts`, `apps/web/app/audio-commute/page.tsx`.
- **Dependencies:** 08 for cards and decks; 10 for due logic.
- **Acceptance:**
  - [ ] A suspended card is never returned.
  - [ ] `limit=500` is rejected by the query schema.
  - [ ] A cloze front with `____` is spoken with the blank word.
  - [ ] An empty due list returns `cues: []` with `ok` true.
- **Test plan:** route tests with seeded cards including a suspended and an empty-front card.
- **Sources:** `apps/web/src/server/handlers/audio/circadian/commute/route.ts`, `packages/db/src/repos/audio.ts`, `apps/web/app/audio-commute/page.tsx`; read.
- **Baseline:** [x] `apps/web/src/server/handlers/audio/circadian/commute/route.ts`.
- **Arabic and RTL:** The feed route speaks JSON only; spoken prompts are synthesized in the language detected from the card text (`detectSpeechLang`), so Arabic cards are spoken and keep their own script.

### MTC-402 Commute grading: POST /api/audio/circadian/commute

- **Parent / sub-features:** child of MTC-401.
- **What it does:** POST accepts a finished round of hands-free grades and sends every grade through the one review path `executeReview`, so scheduling, XP and mastery change only there. It then records the session and mints a TMR cue for each graded card so tonight's sleep replay covers today's commute.
- **Rules and edge cases:**
  - 1. Body is `circadianAudioSessionPayloadSchema`: `sessionMode` (commute, sleep_tmr, wind_down), optional `deckId`, `cardsReviewed`, `durationSeconds`, `binauralMode` (default none) and `handsFreeInputs`.
  - 2. Each input has `cardId`, `inputType` (voice_speech, earbud_media_key, accelerometer_tilt, auto_timeout, manual_tap), `grade` 1..4, `latencyMs` and `timestamp`.
  - 3. Latency is clamped to 0..600000 ms before use as review time. The client timestamp is not trusted and the server clock sets the review date.
  - 4. One failing card (for example deleted mid-round) is reported in `failed` and does not stop the others.
  - 5. Session logging and cue minting run after grading and are wrapped so that a failure adds a string to `warnings` and never turns the response into an error, which prevents a retry that would grade twice.
  - 6. The session row stores `cardsReviewed` as the real graded count, not the client value.
  - 7. Response: `{ ok, session, gradedCount, failed, tmrCuesMinted, warnings }`.
- **Data:** writes `revlog` and card state through `executeReview`; inserts one `circadian_audio_sessions` row; upserts `tmr_cues`.
- **API and events:** `POST /api/audio/circadian/commute`. No events.
- **UI:** the page shows a completion state with graded count and warnings from the response.
- **Repo placement:** `apps/web/src/server/handlers/audio/circadian/commute/route.ts`, `packages/core/src/circadian/index.ts` (schemas), `packages/db/src/repos/circadian.ts`.
- **Dependencies:** MTC-301 for cue minting; the review path in 10.
- **Acceptance:**
  - [ ] Two valid grades and one deleted card give `gradedCount` 2 and one `failed` entry.
  - [ ] A failure while recording the session returns 200 with a warning.
  - [ ] `cardsReviewed` in the session row equals `gradedCount`.
  - [ ] A latency of 700000 is stored as 600000.
- **Test plan:** route test with a deleted card and with a stubbed failure in session logging.
- **Sources:** `apps/web/src/server/handlers/audio/circadian/commute/route.ts`, `packages/core/src/circadian/index.ts`; read.
- **Baseline:** [x] `apps/web/src/server/handlers/audio/circadian/commute/route.ts`.
- **Arabic and RTL:** The grading route speaks JSON only; hands-free grades change scheduling through the shared review path with no rendered text.

### MTC-403 Recall pause scaling and binaural presets

- **Parent / sub-features:** child of MTC-401.
- **What it does:** The silent gap before the answer is spoken grows with how stable the memory already is. `calculateAudioRecallPauseMs(stability, priorLatencyMs?)` computes 1.5 + 0.8*ln(1+S) seconds, optionally blends 30 percent of a prior latency, and clamps to 2.5 to 8.0 seconds. Optional binaural beats are two oscillators in the left and right ear from `getBinauralFrequencies`.
- **Rules and edge cases:**
  - 1. Non-finite or negative stability counts as 0, which gives the 2.5 s floor.
  - 2. A prior latency is used only between 500 and 20000 ms; then pause = 0.7*pause + 0.3*prior.
  - 3. Presets: gamma 200/240 Hz (beat 40), alpha 210/220 (beat 10), delta 100/102.5 (beat 2.5, although the id says delta_2hz), none 0.
  - 4. The page default is `none`; the route default of `gamma_40hz` only selects which preset the response echoes.
  - 5. Binaural gain is a fixed 0.08 and the end-of-pause chime is 440 Hz at 0.05 for 0.15 s.
  - 6. The beat effect needs headphones; the page does not say so.
- **Data:** constants `BINAURAL_PRESETS`; no storage.
- **API and events:** preset returned by the GET in MTC-401; mode saved on the session row.
- **UI:** a binaural selector and a pause countdown (`pauseRemainingMs`) in classic mode.
- **Repo placement:** `packages/core/src/circadian/index.ts`, `apps/web/app/audio-commute/page.tsx`.
- **Dependencies:** MTC-401.
- **Acceptance:**
  - [ ] Stability 0 gives 2500 ms and stability 1000 gives 7027 ms; the 8000 ms ceiling is only reached at a stability of about 3377, where the clamp bites.
  - [ ] Stability 7 with no prior gives 3164 ms.
  - [ ] A prior latency of 400 ms is ignored.
  - [ ] `delta_2hz` produces a 2.5 Hz difference between the channels.
- **Test plan:** unit tests on the formula, the clamps and the blend window.
- **Sources:** `packages/core/src/circadian/index.ts`; read.
- **Baseline:** [x] `packages/core/src/circadian/index.ts`.
- **Arabic and RTL:** Pause scaling is pure maths over stability and latency; the binaural presets are audio, so no display text is involved.

### MTC-404 Classic mode: speak, pause, answer, grade

- **Parent / sub-features:** child of MTC-401.
- **What it does:** Classic mode reads the prompt with speech synthesis, shows a countdown for the pause, plays a chime, speaks the answer, then waits for a grade. Grades come from four on-screen buttons or from earbud media keys through the Media Session API: next track records Good (3) and previous track records Again (1). Pause pauses the round.
- **Rules and edge cases:**
  - 1. Phases: idle, prompt, pause, answer, grading.
  - 2. Each grade records `cardId`, input type (`manual_tap` or `earbud_media_key`), grade, latency from the prompt start and an ISO timestamp.
  - 3. Grades are held in memory and sent once, when the last card is graded. Leaving the page earlier loses every grade of the round.
  - 4. If the browser has no Media Session API the media keys do nothing and the buttons remain.
  - 5. Handlers are removed when playback stops or the page unmounts.
  - 6. If speech synthesis is missing the phase falls through on a fallback timer instead of speaking.
  - 7. A new round resets the index, the inputs and the save state and refetches cues.
  - 8. Both handlers on the route call `requirePrincipal` before reading anything, so a request with no credential is 401 and grades nothing. The owner comes from the principal, never from the body.
- **Data:** in-memory `GradedInput[]` until the single POST.
- **API and events:** one `POST /api/audio/circadian/commute` per finished round.
- **UI:** a view switch between the studio (MTC-405) and the classic view, Play, Pause, four grade buttons, completion panel.
- **Repo placement:** `apps/web/app/audio-commute/page.tsx`.
- **Dependencies:** MTC-402.
- **Acceptance:**
  - [ ] Next track while a card is in grading records grade 3 with input type `earbud_media_key`.
  - [ ] Grading the last card sends exactly one POST.
  - [x] Grading 3 of 12 cards and closing the tab sends those 3, as a partial round.
  - [x] A request with no credential is refused with 401 on both GET and POST.
- **Test plan:** component test with mocked speech and a stubbed Media Session.
- **Sources:** `apps/web/app/audio-commute/page.tsx`; read.
- **Baseline:** [x] `apps/web/app/audio-commute/page.tsx`; partial save built: an abandoned round sends only the grades no POST has carried, on `pagehide`, on `visibilitychange` to hidden, and when the learner starts another round. The route already accepted a partial `handsFreeInputs` list; the page now sends one. A grade is never sent twice, so the finished round stays a single POST. Both handlers now start with `requirePrincipal`; the route test covers the 401 on each.
- **Arabic and RTL:** Speech output uses the language detected from the card text, so Arabic cards are spoken; the countdown and the four grade buttons are English labels with no mirrored layout rule.

### MTC-405 Voice studio: spoken commands and answer match

- **Parent / sub-features:** child of MTC-401.
- **What it does:** The Hands-Free Voice Studio listens with the Web Speech recogniser and treats spoken words as commands: reveal, flip or show reveals the answer; easy, good, hard and again or repeat grade 4, 3, 2 and 1; skip moves on. After reveal it scores the spoken transcript against the card's back with `spokenMatchPercent`, the share of target words that appear in the transcript.
- **Rules and edge cases:**
  - 1. Command words are matched by substring in this order: reveal group, easy, good, hard, again or repeat, skip. A transcript that contains two command words acts on the first in that order.
  - 2. Recognition is continuous with interim results and `lang` fixed to en-US; the command check runs on every result event, including interim ones.
  - 3. If the match function returns null the displayed match is 75.
  - 4. `spokenMatchPercent` is 0 for an empty transcript and null when the target has no words.
  - 5. Speech output uses `detectSpeechLang` on the cleaned text and strips HTML tags and cloze markers.
  - 6. Grades call `onGradeCard(cardId, grade)`; the studio does not itself talk to the server.
- **Data:** in-memory transcript, match percent and graded count.
- **API and events:** none directly; grades go to the parent through `onGradeCard`.
- **UI:** Car-mode studio with listen, skip, speech rate and a match readout.
- **Repo placement:** `apps/web/src/components/AudioCommuteStudio.tsx`, `apps/web/src/lib/speech-text.ts`.
- **Dependencies:** MTC-402 for persistence.
- **Acceptance:**
  - [ ] Saying reveal shows and speaks the answer.
  - [ ] Saying good grades 3 and advances.
  - [ ] A transcript with no word of the target gives match 0.
  - [ ] Missing recognition support leaves the buttons usable.
- **Test plan:** unit tests on the command order and on `spokenMatchPercent`; component test with a fake recogniser.
- **Sources:** `apps/web/src/components/AudioCommuteStudio.tsx`, `apps/web/src/lib/speech-text.ts`; read.
- **Baseline:** [x] `apps/web/src/components/AudioCommuteStudio.tsx`.
- **Arabic and RTL:** recognition is en-US only; an Arabic answer cannot be matched or commanded.

### MTC-406 GET /api/audio/digest and AS-BUILT gaps

- **Parent / sub-features:** child of MTC-401; gaps for 46.04.
- **What it does:** `GET /api/audio/digest` builds a narration script from due cards for a target number of minutes using `generateAudioDigestScript`. AS-BUILT: diverges from the commute feed. The digest and the commute feed both read `getDueCardsForAudio` but share no cues or pacing, and command words in the learner's answer can grade the card (MTC-405).
- **Rules and edge cases:**
  - 1. Query: `deckId` optional, `limit` default 20 max 100, `minutes` default 10 within 1..60.
  - 2. The route returns `{ ok, script }` and writes nothing, so listening to a digest does not review any card.
  - 3. `AudioDigestCard` on the page presents the script.
  - 4. Closed: `parseSpeechCommand` in `apps/web/src/lib/speech-command.ts` reads only the leading words as whole words, so a command word inside a spoken answer no longer grades or reveals a card.
  - 5. Gap: grades are sent only at round end (MTC-404).
  - 6. Gap: recognition is en-US only.
- **Data:** reads `cards` only.
- **API and events:** `GET /api/audio/digest`.
- **UI:** `AudioDigestCard` on `/audio-commute`.
- **Repo placement:** `apps/web/src/server/handlers/audio/digest/route.ts`, `packages/db/src/repos/audio.ts`, `apps/web/app/audio-commute/page.tsx`.
- **Dependencies:** MTC-401.
- **Acceptance:**
  - [ ] The script is never built for 0 minutes; the value stays within 1..60 or the fallback of 10.
  - [ ] The digest route performs no database write.
  - [ ] A suspended card is absent from the script.
- **Test plan:** route test for bounds and absence of writes.
- **Sources:** `apps/web/src/server/handlers/audio/digest/route.ts`, `packages/db/src/repos/audio.ts`; read.
- **Baseline:** [x] route exists; [ ] gaps open.
- **Arabic and RTL:** The digest route speaks JSON only; the narration script is built from card text in its own script.
