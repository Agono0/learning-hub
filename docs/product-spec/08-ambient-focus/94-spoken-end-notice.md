# 08.94 Ambient focus: saying when a session ends

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/speech.ts` and `apps/web/src/lib/audio-engine.ts`. The chime at the end is AMB-4500; starting by voice is AMB-9300. This covers the sentence the app says when a session ends.

### AMB-9200 One sentence at the end of a session

- **Parent / sub-features:** child of AMB-4500, children AMB-9200.1 (words), AMB-9200.2 (timing), AMB-9200.3 (limits)
- **What it does:** Says a short sentence when a focus session ends, so a user working away from the screen hears the end without looking.
- **Rules and edge cases:**
  - 1. The app says one sentence at the end of a session, naming the minutes that ran, and says nothing else.
  - 2. The sentence follows the chime by a moment rather than overlapping it, so the two do not fight for the speaker.
  - 3. The sentence is spoken once and never repeated, and the app does not speak again when the user comes back to the screen.
  - 4. The minutes in the sentence are the minutes the session ran, not the length the user asked for, so a session stopped early says what it ran.
  - 5. A session that ran less than a minute says nothing, since there is no useful end to announce.
  - 6. The sentence never names the user's task, its note or its project, so a spoken line in a shared room gives nothing away.
  - 7. Where a break follows a session, the app says the session's sentence at the end of the session and the break's own sentence at the end of the break, and never both at once.
- **Data:** session.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** audio engine, session screen.
- **Dependencies:** AMB-4500.
- **Acceptance:**
  - [ ] One sentence.
  - [ ] After the chime.
  - [ ] Once, not on return.
  - [ ] Ran minutes.
  - [ ] Nothing about the task.
- **Test plan:** device check of a session end and of a session stopped early, unit (sentence text).
- **Sources:** our design.
- **Baseline:** `[ ]` no session speaks. `apps/web/src/lib/speech.ts` exports `isSpeechAvailable()`, `speak(text, lang?)` and `stopSpeaking()`, and `apps/web/src/lib/audio-engine.ts` exports `speakText(text, options)`, `stopSpeaking()`, `listenForSpeech(timeoutMs)` and `playChime(...)` with a `SpeechSynthesisOptions` interface, so speaking exists but nothing calls it at session end.
- **Arabic and RTL:** The sentence is translated, and the minutes take the Arabic plural form for the number.

### AMB-9201 When the device cannot speak

- **Parent / sub-features:** child of AMB-9200, children AMB-9201.1 (muted), AMB-9201.2 (no voice), AMB-9201.3 (limits)
- **What it does:** Falls back to the screen when the device is muted or has no voice, without dropping the end of the session.
- **Rules and edge cases:**
  - 1. Where the device is muted, the app speaks nothing and shows the same sentence on the session screen instead.
  - 2. Where the browser has no speech at all, the app speaks nothing, shows the sentence, and does not offer a setting it cannot honour.
  - 3. The chime still plays when the device is muted but its volume is up, and the sentence is skipped, since a chime is not words.
  - 4. The app never raises the device's volume to be heard and never asks the user to turn it up.
  - 5. Where speech fails after it starts, the app stops trying and shows the sentence, and the session stays recorded as ended.
  - 6. The sentence on screen stays for the length of the end state and then goes, like any other end state line.
  - 7. The app never speaks the sentence later, when the device is unmuted, since a notice about a session that ended has passed.
- **Data:** session.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** audio engine, session screen.
- **Dependencies:** AMB-9200.
- **Acceptance:**
  - [ ] Muted means screen, not silence.
  - [ ] No voice means screen.
  - [ ] Chime still plays.
  - [ ] Volume untouched.
  - [ ] No delayed speak.
- **Test plan:** device checks with the device muted, with speech absent and with a failed speak call.
- **Sources:** our design.
- **Baseline:** `[ ]` `isSpeechAvailable()` exists and nothing checks it before speaking.
- **Arabic and RTL:** The screen sentence is translated.

### AMB-9202 A session the user ends early

- **Parent / sub-features:** child of AMB-9200, children AMB-9202.1 (stop), AMB-9202.2 (mid sentence), AMB-9202.3 (limits)
- **What it does:** Stops the sentence when the user ends a session themselves, so the app does not talk over them.
- **Rules and edge cases:**
  - 1. Where a user stops a session before its length, the app speaks nothing about the end, since the user just did the thing the sentence would announce.
  - 2. The chime plays once on a stop, as it does at a natural end, and the app does not add a sentence after it.
  - 3. Where the user stops a session while the app is speaking a sentence, the app stops speaking at once.
  - 4. A sentence cut off by a stop is not resumed and does not play again.
  - 5. The app never speaks a sentence about a session that a user ended, and it never asks whether they meant to end it.
  - 6. A session stopped in its first minute follows AMB-9303, which counts nothing, and still says nothing aloud.
  - 7. Where the user starts another session straight after a stop, the app does not speak over the start.
- **Data:** session.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** session screen.
- **Dependencies:** AMB-9200.
- **Acceptance:**
  - [ ] No sentence on a user stop.
  - [ ] Chime once.
  - [ ] Speaking stops with the session.
  - [ ] No resume.
  - [ ] No question asked.
- **Test plan:** device check of a stop during a sentence, unit (stop path sets no sentence).
- **Sources:** our design.
- **Baseline:** `[ ]` `stopSpeaking()` exists in both `speech.ts` and `audio-engine.ts`; no session calls it.
- **Arabic and RTL:** Direction independent.

### AMB-9203 A long session and a break

- **Parent / sub-features:** child of AMB-9200, children AMB-9203.1 (long), AMB-9203.2 (breaks), AMB-9203.3 (limits)
- **What it does:** Keeps the end of a long session from turning into a report, and keeps a break's end short.
- **Rules and edge cases:**
  - 1. A session of any length ends with the same one sentence, and a long session never adds a summary, a total for the day or a word about how the user did.
  - 2. A break ends with its own short sentence naming that the break is over, and never names the session that follows.
  - 3. Where a user has run several sessions in a day, the sentence still names only the session that just ended.
  - 4. The app never speaks a count of sessions, a streak or a total, since those live on screen where the user chose to look.
  - 5. A break that the user ends early says nothing, on the same rule as AMB-9202.
  - 6. A session that runs past its length without the app noticing speaks the sentence when it notices, once.
  - 7. The app never shortens the sentence for a long session or lengthens it for a short one; the words are the same at any length.
- **Data:** session.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** session screen.
- **Dependencies:** AMB-9200.
- **Acceptance:**
  - [ ] Same sentence at any length.
  - [ ] Break sentence separate.
  - [ ] One session named.
  - [ ] No counts or streaks.
  - [ ] Late notice speaks once.
- **Test plan:** device checks of a long session, a break end and a late end; unit (no count in the sentence).
- **Sources:** our design.
- **Baseline:** `[ ]` no session end path speaks and no break end exists.
- **Arabic and RTL:** Both sentences are translated.

### AMB-9204 What the spoken notice does not promise

- **Parent / sub-features:** child of AMB-9200, children AMB-9204.1 (no voice choice), AMB-9204.2 (no reading of notes), AMB-9204.3 (limits)
- **What it does:** Holds the notice to one fixed sentence and keeps the app out of reading a user's own words aloud.
- **Rules and edge cases:**
  - 1. The app offers no choice of voice, speed or pitch, and the sentence uses the device's own voice for the user's language.
  - 2. The app never reads a task name, a note, a project or a page aloud, at the end of a session or anywhere else.
  - 3. The app has no setting to turn the sentence on or off on its own; muting the device is how a user silences it, as AMB-9201 says.
  - 4. No copy promises that the notice will be heard, since a muted device or a sleeping phone will not speak.
  - 5. The app never speaks the notice through a service of its own, and the sentence is built on the device.
  - 6. No copy calls the notice a reminder, since a reminder is something a user sets and this arrives on its own.
  - 7. The help states in one sentence that the app says when a session ends and nothing else aloud.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-9200.
- **Acceptance:**
  - [ ] No voice settings.
  - [ ] Nothing of the user's read aloud.
  - [ ] No separate on and off.
  - [ ] No promise of being heard.
  - [ ] Behaviour stated.
- **Test plan:** copy review, code check that the sentence takes no user text.
- **Sources:** our design.
- **Baseline:** `[ ]` `speak(text, lang?)` and `speakText(text, options)` take text and options and no session calls either.
- **Arabic and RTL:** The sentence is translated.
