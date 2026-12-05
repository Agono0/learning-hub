# 08.84 Ambient focus: a call arrives during a session

Repo checked at commit e8b2e70c. Template: `../00-entry-template.md`. Baseline read from the audio engine and the session record code. Everything below is our design unless a Sources line says otherwise. Audio interruption is AMB-4700 and pausing is AMB-2000s; this covers a phone call.

### AMB-8200 A call takes the audio

- **Parent / sub-features:** child of AMB-4700, children AMB-8200.1 (silence), AMB-8200.2 (session), AMB-8200.3 (limits)
- **What it does:** Keeps a call from being mixed with the scene, since a caller should not hear rain.
- **Rules and edge cases:**
  - 1. When a call takes the audio output, the scene stops at once and the session keeps running.
  - 2. The session's timer keeps counting during the call, and no minutes are dropped.
  - 3. The app never plays the scene through the call and never mixes it into the call audio.
  - 4. The app never raises the scene's level to be heard over the call.
  - 5. A test asserts the scene stops on an interruption.
  - 6. A test asserts the timer keeps running.
  - 7. A test asserts no mixing path exists.
- **Data:** session state.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** audio engine, session code.
- **Dependencies:** AMB-4700.
- **Acceptance:**
  - [ ] Scene stops.
  - [ ] Timer runs.
  - [ ] Never mixed into a call.
  - [ ] No level change.
- **Test plan:** integration (interruption), unit (timer).
- **Sources:** our design.
- **Baseline:** `[ ]` interruption handling unstated.
- **Arabic and RTL:** Not applicable.

### AMB-8201 What the session screen shows during a call

- **Parent / sub-features:** child of AMB-8200, children AMB-8201.1 (screen), AMB-8201.2 (message), AMB-8201.3 (limits)
- **What it does:** Keeps a user who comes back to the app from wondering why the scene is quiet.
- **Rules and edge cases:**
  - 1. The screen states that the scene is paused while another app is using the audio, in one line.
  - 2. The line is gone as soon as the scene plays again, and no second line replaces it.
  - 3. The timer keeps showing the time left, and the line never covers it.
  - 4. The app never shows a paused session as ended or as a break.
  - 5. A test asserts the line appears.
  - 6. A test asserts it is gone when the scene plays.
  - 7. A test asserts the session is not marked ended.
- **Data:** audio state.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** session screen.
- **Dependencies:** AMB-8200.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Gone when playing.
  - [ ] Timer still visible.
  - [ ] Not marked ended.
- **Test plan:** unit (line), integration (interruption).
- **Sources:** our design.
- **Baseline:** `[ ]` no line.
- **Arabic and RTL:** The line is translated.

### AMB-8202 A call that runs past the session's end

- **Parent / sub-features:** child of AMB-8200, children AMB-8202.1 (end), AMB-8202.2 (record), AMB-8202.3 (limits)
- **What it does:** Settles what a session does when it ends while the audio is elsewhere.
- **Rules and edge cases:**
  - 1. A session whose length runs out during a call ends at its length, as any session does.
  - 2. The record holds the full length, since the timer ran, and states that the scene was paused for part of it.
  - 3. The end notice is not shown while another app has the audio, and it is not shown afterwards either.
  - 4. The app never extends a session because the audio was taken away.
  - 5. A test asserts the session ends at its length.
  - 6. A test asserts the record notes the pause.
  - 7. A test asserts no extension path exists.
- **Data:** session record.
- **API and events:** none.
- **UI:** the record view.
- **Repo placement:** session code.
- **Dependencies:** AMB-8200.
- **Acceptance:**
  - [ ] Ends at its length.
  - [ ] Full length recorded.
  - [ ] Pause noted.
  - [ ] No extension.
- **Test plan:** unit (end during pause), integration (record).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for an end during a pause.
- **Arabic and RTL:** The record line is translated.

### AMB-8203 The scene after the call ends

- **Parent / sub-features:** child of AMB-8200, children AMB-8203.1 (resume), AMB-8203.2 (level), AMB-8203.3 (limits)
- **What it does:** Keeps the scene coming back at the level the user set, not louder.
- **Rules and edge cases:**
  - 1. The scene resumes when the audio output is free again, at the level it had before the interruption.
  - 2. A session that ended during the call does not resume, and nothing plays.
  - 3. The app never resumes louder and never fades in over more than a second.
  - 4. The app never resumes in a different scene from the one that was playing.
  - 5. A test asserts the level is unchanged on resume.
  - 6. A test asserts an ended session does not resume.
  - 7. A test asserts the same scene returns.
- **Data:** scene level, session state.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** audio engine.
- **Dependencies:** AMB-8200.
- **Acceptance:**
  - [ ] Resumes at the same level.
  - [ ] Ended sessions stay ended.
  - [ ] No boost.
  - [ ] Same scene.
- **Test plan:** unit (resume level), integration (interruption).
- **Sources:** our design.
- **Baseline:** `[ ]` resume rules unstated.
- **Arabic and RTL:** Not applicable.

### AMB-8204 What an interruption does not do

- **Parent / sub-features:** child of AMB-8200, children AMB-8204.1 (no record), AMB-8204.2 (wording), AMB-8204.3 (limits)
- **What it does:** Keeps the app from knowing or saying anything about the call itself.
- **Rules and edge cases:**
  - 1. The app never reads who called, when, or for how long, and it records none of it.
  - 2. The record states only that the scene was paused while another app used the audio.
  - 3. No copy mentions a call, a caller or a conversation.
  - 4. The help states that a session keeps running when another app takes the audio, in one sentence.
  - 5. Wording is checked by the prohibited terms test used in this folder.
  - 6. A test asserts no call data is read.
  - 7. A test asserts no call wording exists.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-8200.
- **Acceptance:**
  - [ ] No call data.
  - [ ] Generic record line.
  - [ ] No call wording.
  - [ ] Behaviour stated.
- **Test plan:** copy review, unit (no read).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
