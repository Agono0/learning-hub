# 08.95 Ambient focus: starting a session by voice

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/audio-engine.ts` and `apps/web/src/lib/speech.ts`. Corrected 2026-12-02: one baseline said no screen calls `listenForSpeech`, and two do; the negative is now the narrow one that is true. The spoken end notice is AMB-9200; the chime on start is AMB-4500. This covers a session started by saying so.

### AMB-9300 Saying a session length to start

- **Parent / sub-features:** child of AMB-4500, children AMB-9300.1 (words), AMB-9300.2 (lengths), AMB-9300.3 (limits)
- **What it does:** Starts a focus session when the user says a length out loud, using the listening the audio engine already does.
- **Rules and edge cases:**
  - 1. The app listens only after the user presses the microphone control, for one phrase, and stops listening when it has heard one or when six seconds pass with nothing.
  - 2. A spoken length is a number of minutes between five and one hundred and eighty, and the app accepts the words for a number as well as digits.
  - 3. A phrase with no number, or a number outside that range, starts nothing and the app says in one line what it heard and what it can start.
  - 4. The app never guesses a length from a phrase that carries none, and it never starts the last length the user chose without being asked.
  - 5. Where the phrase carries a length and a word the app does not use, such as a session name, the length still starts the session and the extra word is ignored.
  - 6. A session started by voice runs as any other session does, with the same end notice and the same record.
  - 7. The app never listens while a session runs, and the microphone control is not shown during a session.
- **Data:** session.
- **API and events:** session start.
- **UI:** the session screen.
- **Repo placement:** audio engine, session screen.
- **Dependencies:** AMB-4500.
- **Acceptance:**
  - [ ] Press to listen, one phrase.
  - [ ] Five to one hundred and eighty minutes.
  - [ ] One line when it cannot start.
  - [ ] No guessed length.
  - [ ] Not listening during a session.
- **Test plan:** unit (phrase parsing across the range and its edges), device check of the six second stop.
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` exports `listenForSpeech(timeoutMs = 6000): Promise<string>` and `speakText(text, options)` with a `SpeechSynthesisOptions` interface, so listening and speaking exist, but nothing turns a heard phrase into a session.
- **Arabic and RTL:** The control is translated, and a spoken length in Arabic is read as a number like any other.

### AMB-9301 Confirming what it heard

- **Parent / sub-features:** child of AMB-9300, children AMB-9301.1 (repeat back), AMB-9301.2 (no reading of the session), AMB-9301.3 (limits)
- **What it does:** Says the length back once before the session starts, so a misheard number costs a word rather than a session.
- **Rules and edge cases:**
  - 1. The app says the length it heard in one short sentence and starts the session in the same action, without waiting for a second answer.
  - 2. The sentence names minutes, as in the end notice, and never says a duration as a fraction of an hour.
  - 3. The app speaks the confirmation only when the device is not muted and speech is available, and it starts the session whether or not the sentence is spoken.
  - 4. The app never reads the session's name, its task or any note aloud in the confirmation.
  - 5. Where the user's device is muted, the app shows the same sentence on screen for the length of the start, then lets it go.
  - 6. The confirmation is not a session record and never appears in the user's history.
  - 7. Where speech fails after the session starts, the session runs and the app does not retry the sentence.
- **Data:** session.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** audio engine, session screen.
- **Dependencies:** AMB-9300.
- **Acceptance:**
  - [ ] One sentence, no second answer.
  - [ ] Minutes, not fractions.
  - [ ] Session starts regardless.
  - [ ] Nothing else read aloud.
  - [ ] Muted case on screen.
- **Test plan:** unit (confirmation text), device check with the device muted and with speech unavailable.
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/speech.ts` exports `isSpeechAvailable()`, `speak(text, lang?)` and `stopSpeaking()`; no session speaks a confirmation.
- **Arabic and RTL:** The sentence is translated, and minutes take the Arabic plural form for the number.

### AMB-9302 The microphone refused

- **Parent / sub-features:** child of AMB-9300, children AMB-9302.1 (no permission), AMB-9302.2 (the control), AMB-9302.3 (limits)
- **What it does:** Handles a device that will not give the microphone, without asking again and again or hiding the manual start.
- **Rules and edge cases:**
  - 1. Where the device refuses the microphone, the app says in one line that it cannot listen and leaves the manual start where it was.
  - 2. The app never asks for the microphone again in the same visit after a refusal, and it asks again on a later visit only when the user presses the microphone control.
  - 3. The microphone control stays visible after a refusal, so a user who changes the device setting can use it without reloading.
  - 4. A refusal never starts a session, never starts the last length and never leaves the app listening in the background.
  - 5. The app records no audio and keeps no recording, since listening returns words and not a file.
  - 6. Where the browser has no speech recognition at all, the app does not show the microphone control.
  - 7. The one line never blames the user and never names a browser setting, since the app cannot see why the device refused.
- **Data:** none.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** audio engine, session screen.
- **Dependencies:** AMB-9300.
- **Acceptance:**
  - [ ] One line on refusal.
  - [ ] No repeat ask in the visit.
  - [ ] Control stays.
  - [ ] Nothing starts.
  - [ ] No recording kept.
- **Test plan:** device check with the microphone refused and with recognition absent.
- **Sources:** our design.
- **Baseline:** `[ ]` `listenForSpeech` (`apps/web/src/lib/audio-engine.ts:80`) is called by two screens already - the review page at `apps/web/app/review/page.tsx:692` and `:827`, and the voice tutor at `apps/web/app/voice-tutor/page.tsx:185` - so listening is wired and the earlier line here that said no screen calls it was wrong. Neither screen starts or refuses a focus session, so the refusal path this entry describes still has nothing behind it.
- **Arabic and RTL:** The line is translated.

### AMB-9303 A phrase heard wrong

- **Parent / sub-features:** child of AMB-9300, children AMB-9303.1 (undo), AMB-9303.2 (no retry), AMB-9303.3 (limits)
- **What it does:** Lets a user stop a session the app started from a misheard phrase, in one action.
- **Rules and edge cases:**
  - 1. A session started by voice can be stopped in its first minute by the same control that stops any session, and stopping it records no completed session.
  - 2. A session stopped in its first minute leaves no time against the day's total and no entry in the history.
  - 3. The app never asks whether the length was right, since that question would arrive after the user already knows.
  - 4. The app never listens again after a start to check what it heard.
  - 5. Where the user stops a session by voice started in error, the app does not offer to start another one.
  - 6. A session that ran past its first minute counts as any other session, and stopping it records the time it ran.
  - 7. The app never changes a session's length after it starts, by voice or otherwise.
- **Data:** session.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** session screen.
- **Dependencies:** AMB-9300.
- **Acceptance:**
  - [ ] Stop in the first minute.
  - [ ] Nothing counted.
  - [ ] No follow-up question.
  - [ ] No second listen.
  - [ ] No length change mid-session.
- **Test plan:** unit (first minute accounting), device check of a stop within a minute.
- **Sources:** our design.
- **Baseline:** `[ ]` no voice start and no first minute rule.
- **Arabic and RTL:** Direction independent.

### AMB-9304 What voice start does not promise

- **Parent / sub-features:** child of AMB-9300, children AMB-9304.1 (no wake word), AMB-9304.2 (no cloud), AMB-9304.3 (limits)
- **What it does:** Keeps the app from becoming an always listening assistant while it offers one spoken command.
- **Rules and edge cases:**
  - 1. The app has no wake word and never listens without the user pressing the microphone control.
  - 2. The app offers one spoken command, a session length, and reads no other command from a phrase.
  - 3. The app never sends audio to a service of its own, and where the browser's recognition uses a network the app says so in one sentence in help.
  - 4. No copy calls the app a voice assistant or says it can be talked to, since one command is not a conversation.
  - 5. The app never keeps a transcript of what it heard beyond the phrase it acted on.
  - 6. The microphone control is not shown on a device where recognition is absent, as AMB-9302 says.
  - 7. The help states in one sentence that the app listens only while the control is held to and only for a length.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-9300.
- **Acceptance:**
  - [ ] No wake word.
  - [ ] One command.
  - [ ] Network stated.
  - [ ] No assistant claim.
  - [ ] Behaviour stated.
- **Test plan:** copy review, code check that recognition is only started from the control.
- **Sources:** our design.
- **Baseline:** `[ ]` `listenForSpeech` takes a timeout and nothing else, so no command handling exists.
- **Arabic and RTL:** The sentence is translated.
