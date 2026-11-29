# 08.388 Ambient focus: the voice and chime helpers in the audio engine

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session that survives a restart is AMB-4700, one sentence at the end of a session is AMB-9200, and the helpers are `listenForSpeech`, `playChime` and `acquireWakeLock` in `apps/web/src/lib/audio-engine.ts`.

### AMB-38800 Speech heard in one fixed language

- **Parent / sub-features:** child of AMB-4700, children AMB-38800.1 (the language), AMB-38800.2 (the listener), AMB-38800.3 (limits)
- **What it does:** Records that `speakText` picks a language from the text with `detectSpeechLang`, while `listenForSpeech` always sets `en-US`, and sets the rule that listening follows the language the app just spoke.
- **Rules and edge cases:**
  - 1. A spoken question is listened for in the language it was spoken in, on the rule in AMB-4700.
  - 2. The app never listens in English for an answer to an Arabic question, on the rule in AMB-38804.
  - 3. A user who answers hears the reply handled in the same language, on the rule in AMB-38800.
  - 4. The app never guesses the language from the user's own voice, on the rule in AMB-38800.
  - 5. A caller that passes no language gets the language last spoken, on the rule in AMB-38802.
  - 6. The app never changes the language mid-session without a cue, on the rule in AMB-38804.
  - 7. A test spoken in Arabic asserts the recognizer language is not `en-US`, on the rule in AMB-38801.
- **Data:** the session's own spoken language.
- **API and events:** none.
- **UI:** the voice prompt; states: listening.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for `listenForSpeech`.
- **Dependencies:** AMB-4700.
- **Acceptance:**
  - [ ] Same language heard.
  - [ ] No English default for Arabic.
  - [ ] Reply in kind.
  - [ ] No voice guessing.
  - [ ] Test covers it.
- **Test plan:** unit (recognizer language follows the spoken text), manual script (ask in Arabic and answer).
- **Sources:** `apps/web/src/lib/audio-engine.ts`.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` sets `recognition.lang = 'en-US'` at commit 37105ab while `speakText` uses `detectSpeechLang`.
- **Arabic and RTL:** An Arabic answer must be heard as Arabic; the transcript shows right to left.

### AMB-38801 A listen that ends with nothing heard

- **Parent / sub-features:** child of AMB-38800, children AMB-38801.1 (the empty result), AMB-38801.2 (the listener), AMB-38801.3 (limits)
- **What it does:** Records that `listenForSpeech` resolves with an empty string for a timeout of 6,000 ms, an error, an end with no result, a missing recognizer and a server render, and sets the rule that the caller can tell silence from failure.
- **Rules and edge cases:**
  - 1. A caller can tell a silent listen from a recognizer that is missing, on the rule in AMB-4700.
  - 2. The app never treats a missing recognizer as the user saying nothing, on the rule in AMB-38804.
  - 3. A user on a browser with no recognizer is told voice answers are not available, on the rule in AMB-38801.
  - 4. The app never loops back to listen again after an error, on the rule in AMB-38801.
  - 5. A user who stays silent for the timeout is offered a touch answer, on the rule in AMB-38802.
  - 6. The app never aborts a recognizer that already returned a result, on the rule in AMB-38804.
  - 7. A test lists the five empty cases and finds each one distinguishable, on the rule in AMB-38800.
- **Data:** the listen's own outcome.
- **API and events:** none.
- **UI:** the voice prompt; states: nothing heard.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for `listenForSpeech`.
- **Dependencies:** AMB-38800.
- **Acceptance:**
  - [ ] Silence told from failure.
  - [ ] Missing recognizer named.
  - [ ] No relisten loop.
  - [ ] Touch answer offered.
  - [ ] Five cases tested.
- **Test plan:** unit (five empty cases), manual script (run a listen with the microphone blocked).
- **Sources:** `apps/web/src/lib/audio-engine.ts`.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` resolves `''` in every non-result path at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-38802 A cue the browser blocked

- **Parent / sub-features:** child of AMB-38800, children AMB-38802.1 (the cue), AMB-38802.2 (the listener), AMB-38802.3 (limits)
- **What it does:** Records that `playChime` swallows an autoplay block and plays nothing, and that the cues differ only by pitch (listen 660, success 880, fail 280 hertz), and sets a rule for a user who cannot hear a pitch.
- **Rules and edge cases:**
  - 1. A cue the browser blocked is shown as a visible mark instead, on the rule in AMB-4700.
  - 2. The app never makes a cue the only sign of success or failure, on the rule in AMB-38804.
  - 3. A user who hears no cue still sees the result named, on the rule in AMB-38802.
  - 4. The app never tells success from failure by pitch alone, on the rule in AMB-38802.
  - 5. A user who unlocks audio with a touch hears the next cue, on the rule in AMB-38803.
  - 6. The app never opens a second audio context for a cue, on the rule in AMB-38804.
  - 7. A test blocks the context and finds a visible mark for each cue, on the rule in AMB-38801.
- **Data:** the cue's own kind.
- **API and events:** none.
- **UI:** the session screen; states: cue blocked.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for `playChime`.
- **Dependencies:** AMB-38800.
- **Acceptance:**
  - [ ] Visible mark.
  - [ ] Never sound only.
  - [ ] Result named.
  - [ ] Touch unlocks.
  - [ ] One context.
- **Test plan:** unit (blocked context shows a mark), manual script (open the page with autoplay blocked).
- **Sources:** `apps/web/src/lib/audio-engine.ts`.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` ends `playChimeOnSharedGraph` in an empty catch at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-38803 A screen lock that ends when the tab is hidden

- **Parent / sub-features:** child of AMB-38800, children AMB-38803.1 (the lock), AMB-38803.2 (the listener), AMB-38803.3 (limits)
- **What it does:** Records that `acquireWakeLock` returns null when the request is refused or the browser has no support, and that it requests once with no handler for a release, and sets the rule that the lock is asked for again when the page is visible again.
- **Rules and edge cases:**
  - 1. A screen lock is requested again when the page becomes visible, on the rule in AMB-4700.
  - 2. The app never assumes the lock is still held after a hidden page, on the rule in AMB-38804.
  - 3. A user who sees the screen dim during a session is told the lock was lost, on the rule in AMB-38803.
  - 4. The app never requests the lock in a loop when it is refused, on the rule in AMB-38803.
  - 5. A user on a browser with no support keeps a working session, on the rule in AMB-38802.
  - 6. The app never holds two locks for one session, on the rule in AMB-38804.
  - 7. A test hides and shows the page and finds one new request, on the rule in AMB-38801.
- **Data:** the session's own lock state.
- **API and events:** none.
- **UI:** the session screen; states: lock lost.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for `acquireWakeLock`.
- **Dependencies:** AMB-38800.
- **Acceptance:**
  - [ ] Asked again.
  - [ ] Not assumed held.
  - [ ] Loss told.
  - [ ] No loop.
  - [ ] One lock.
- **Test plan:** unit (visibility change), manual script (switch tabs and back during a session).
- **Sources:** `apps/web/src/lib/audio-engine.ts`.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` requests the lock once and returns the sentinel with no release handling at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-38804 Limits of the voice and chime helpers

- **Parent / sub-features:** child of AMB-38800, children AMB-38804.1 (the limits), AMB-38804.2 (the listener), AMB-38804.3 (checks)
- **What it does:** Holds the limits for the helpers, and never lets one case widen what a cue or a listen promises.
- **Rules and edge cases:**
  - 1. The helpers follow the limits here, on the rule in AMB-4700.
  - 2. The app never promises a spoken answer will be understood, on the rule in AMB-38804.
  - 3. A reader of the spec finds the limits in plain words, on the rule in AMB-38804.
  - 4. The app never changes a limit for one browser, on the rule in AMB-38800.
  - 5. A tester who hits a limit sees which one, on the rule in AMB-38801.
  - 6. The app never counts a limit hit as a fault, on the rule in AMB-38803.
  - 7. A tester who reports a limit finds it logged, on the rule in AMB-38802.
- **Data:** the helpers' own limits.
- **API and events:** none.
- **UI:** none; this is an engine rule.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the helpers.
- **Dependencies:** AMB-38800.
- **Acceptance:**
  - [ ] Plain words.
  - [ ] No understanding promise.
  - [ ] Limit named.
  - [ ] Not a fault.
  - [ ] Report logged.
- **Test plan:** unit (limit path), manual script (read the limits beside the helpers).
- **Sources:** `apps/web/src/lib/audio-engine.ts`.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` holds the helpers at commit 37105ab and no rule covers their limits.
- **Arabic and RTL:** Direction independent.
