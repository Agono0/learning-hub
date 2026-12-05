# 08.74 Ambient focus: a session that cannot start

Repo checked at commit cd47291d. Template: `../00-entry-template.md`. Baseline read from the audio engine and the session record code. Everything below is our design unless a Sources line says otherwise. The audio engine is AMB-4700 and the session start is AMB-1900s; this covers a start that fails.

### AMB-7200 A session that will not start

- **Parent / sub-features:** child of AMB-1900, children AMB-7200.1 (message), AMB-7200.2 (state), AMB-7200.3 (limits)
- **What it does:** Says plainly why a session did not start, since a start button that does nothing is the worst answer.
- **Rules and edge cases:**
  - 1. A start that fails states the reason in one line: no audio output, a scene that cannot load, or a session already running.
  - 2. No session record is written for a start that failed, and no minute is counted.
  - 3. The start button stays available, so the user can try again after fixing the reason.
  - 4. The app never starts a session silently without sound.
  - 5. A test asserts each of the three reasons has its own line.
  - 6. A test asserts no record is written on failure.
  - 7. A test asserts no silent session starts.
- **Data:** session state.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** session code, audio engine.
- **Dependencies:** AMB-1900.
- **Acceptance:**
  - [ ] One line per reason.
  - [ ] No record written.
  - [ ] Start stays available.
  - [ ] Never silent.
- **Test plan:** unit (each failure), integration (no output device).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for a failed start.
- **Arabic and RTL:** The lines are translated.

### AMB-7201 A scene that will not load

- **Parent / sub-features:** child of AMB-7200, children AMB-7201.1 (message), AMB-7201.2 (other scenes), AMB-7201.3 (limits)
- **What it does:** Keeps one broken scene from blocking a session when another scene is fine.
- **Rules and edge cases:**
  - 1. A scene that fails to load is named in the line, and the user is offered the other installed scenes.
  - 2. A scene that fails is not marked as removed, and the user can try it again later.
  - 3. The session never starts with a silent scene in place of the one that failed.
  - 4. The app never deletes a scene that failed to load.
  - 5. A test asserts the failing scene is named and alternatives offered.
  - 6. A test asserts the scene is not removed.
  - 7. A test asserts no silent substitute.
- **Data:** scene state.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** session code, scene load.
- **Dependencies:** AMB-7200.
- **Acceptance:**
  - [ ] Failing scene named.
  - [ ] Alternatives offered.
  - [ ] Scene kept.
  - [ ] No silent substitute.
- **Test plan:** unit (broken scene), integration (alternative start).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for a broken scene.
- **Arabic and RTL:** Scene names render in their own direction.

### AMB-7202 Starting a session with no output device

- **Parent / sub-features:** child of AMB-7200, children AMB-7202.1 (detect), AMB-7202.2 (change), AMB-7202.3 (limits)
- **What it does:** Handles the case where sound has nowhere to go, since a session with no output is not a session.
- **Rules and edge cases:**
  - 1. Where there is no audio output, the app says so before starting and does not start.
  - 2. Where an output device is removed during a session, the session pauses and says why, and it resumes when an output returns.
  - 3. A paused session counts no minutes for the paused stretch, and the record states the pause (AMB-2000s).
  - 4. The app never switches to a device the user did not choose without saying so.
  - 5. A test asserts no start without an output.
  - 6. A test asserts a mid session removal pauses and records the pause.
  - 7. A test asserts no unannounced device switch.
- **Data:** session record.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** audio engine, session code.
- **Dependencies:** AMB-7200.
- **Acceptance:**
  - [ ] No start without output.
  - [ ] Pause on removal.
  - [ ] Pause recorded.
  - [ ] No silent switch.
- **Test plan:** integration (device removed), unit (pause record).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for a missing output.
- **Arabic and RTL:** The line is translated.

### AMB-7203 Trying again after a failure

- **Parent / sub-features:** child of AMB-7200, children AMB-7203.1 (retry), AMB-7203.2 (count), AMB-7203.3 (limits)
- **What it does:** Lets a user retry without the app retrying for them.
- **Rules and edge cases:**
  - 1. Retry starts the session once more, with the same scene and length the user set.
  - 2. The app never retries on its own and has no timed retry.
  - 3. After three failures in a row the line states that the app could not start and offers the audio settings instead of retry.
  - 4. The failure count resets when a session starts successfully.
  - 5. A test asserts retry starts once.
  - 6. A test asserts no automatic retry exists.
  - 7. A test asserts the third failure offers settings.
- **Data:** failure count.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** session code.
- **Dependencies:** AMB-7200.
- **Acceptance:**
  - [ ] Retry once.
  - [ ] No automatic retry.
  - [ ] Settings offered after three.
  - [ ] Count resets on success.
- **Test plan:** unit (count), integration (retry).
- **Sources:** our design.
- **Baseline:** `[ ]` no retry rule.
- **Arabic and RTL:** The line is translated.

### AMB-7204 What a failed start does not do

- **Parent / sub-features:** child of AMB-7200, children AMB-7204.1 (no record), AMB-7204.2 (wording), AMB-7204.3 (limits)
- **What it does:** Keeps a failure from being counted as time worked or as a broken habit.
- **Rules and edge cases:**
  - 1. A failed start is never counted as a session, a minute or a break in a streak.
  - 2. A failed start sends no report and writes no record beyond the local log.
  - 3. No copy blames the user for a failure, and none says the app had trouble.
  - 4. No copy offers to tell the app's maker about the failure.
  - 5. Wording is checked by the prohibited terms test used in this folder.
  - 6. A test asserts no record and no streak effect.
  - 7. A test asserts no network call on failure.
- **Data:** local log.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** session code.
- **Dependencies:** AMB-7200.
- **Acceptance:**
  - [ ] Never counted.
  - [ ] Nothing sent.
  - [ ] No blame.
  - [ ] No report offer.
- **Test plan:** unit (record absent), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** Not applicable.
