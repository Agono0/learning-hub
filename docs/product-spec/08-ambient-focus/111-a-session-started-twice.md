# 08.111 Ambient focus: a session started twice

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/worker/src/study-room.ts` and `apps/web/src/lib/audio-engine.ts`. Starting by voice is AMB-9300; a shortcut start is AMB-10700.

### AMB-11000 Two presses on the start control

- **Parent / sub-features:** child of AMB-2000, children AMB-11000.1 (the second press), AMB-11000.2 (the record), AMB-11000.3 (limits)
- **What it does:** Keeps a second press from starting a second session on top of the first.
- **Rules and edge cases:**
  - 1. A second press on the start control while a session runs does nothing, and the app never starts another session.
  - 2. The start control becomes the stop control as the session starts, so a second press ends the session rather than starting one.
  - 3. The app never queues a session to start after the running one and never starts one when the first ends.
  - 4. A session started twice by two devices counts as one session, since the second start finds a session already running.
  - 5. The record holds one line for the session however many times a user pressed start.
  - 6. The app never asks the user whether they meant to start a second session.
  - 7. The app never counts presses on the start control and never reports them.
- **Data:** session.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** session state.
- **Dependencies:** AMB-2000.
- **Acceptance:**
  - [ ] Second press starts nothing.
  - [ ] Control becomes stop.
  - [ ] Nothing queued.
  - [ ] One session across two devices.
  - [ ] One record line.
- **Test plan:** unit (two starts in quick succession, and from two devices), check the record.
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/worker/src/study-room.ts` keeps one session at a time and nothing guards a second start.
- **Arabic and RTL:** Direction independent.

### AMB-11001 Two presses a second apart on a slow device

- **Parent / sub-features:** child of AMB-11000, children AMB-11001.1 (the wait), AMB-11001.2 (what shows), AMB-11001.3 (limits)
- **What it does:** Keeps a slow start from letting a second press through before the first has landed.
- **Rules and edge cases:**
  - 1. The start control takes no second press until the first start has landed, and the app shows the session's time from the moment the start was taken.
  - 2. The app never shows a spinner on the start control and never leaves the control dead without a sign that the start was taken.
  - 3. A start that fails leaves the control as it was, and the app says so in one line, on the rule in AMB-10900 for a plain line.
  - 4. The app never starts a session twice because a first start was slow, and it never sends two starts.
  - 5. A user who pressed twice sees one session and one line in the record.
  - 6. The app never counts how long a start took and never reports a slow start.
  - 7. A start taken and then abandoned by the app, because the app closed, records no session.
- **Data:** session.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** session state.
- **Dependencies:** AMB-11000.
- **Acceptance:**
  - [ ] No second press until the start lands.
  - [ ] Time from the press.
  - [ ] No spinner.
  - [ ] One start sent.
  - [ ] Failed start says so.
- **Test plan:** unit (a slow start with two presses), device check on a slow connection.
- **Sources:** our design.
- **Baseline:** `[ ]` no start guard exists.
- **Arabic and RTL:** Direction independent.

### AMB-11002 A session started while a break runs

- **Parent / sub-features:** child of AMB-11000, children AMB-11002.1 (the press), AMB-11002.2 (the break), AMB-11002.3 (limits)
- **What it does:** Decides what a start press does during a break.
- **Rules and edge cases:**
  - 1. A start press during a break ends the break and starts the session, and the app never runs both at once.
  - 2. The break's end records nothing, on the rule in AMB-9700, and the app never counts a break as a session.
  - 3. The app never asks the user whether to end the break first.
  - 4. The session starts at the app's own length and the break's remaining time is not added to it.
  - 5. The app never queues a session for the end of a break, on the rule in AMB-11000.
  - 6. A session started this way records one line, with the scene the user had chosen.
  - 7. The app never shows the break's end sentence when a session takes its place.
- **Data:** session, break.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** session state.
- **Dependencies:** AMB-11000.
- **Acceptance:**
  - [ ] Break ends, session starts.
  - [ ] Break records nothing.
  - [ ] No question asked.
  - [ ] Remaining break time dropped.
  - [ ] One record line.
- **Test plan:** unit (start during a break), check the record and the scene.
- **Sources:** our design.
- **Baseline:** `[ ]` no break state exists.
- **Arabic and RTL:** Direction independent.

### AMB-11003 A session started from two places at once

- **Parent / sub-features:** child of AMB-11000, children AMB-11003.1 (voice and control), AMB-11003.2 (two devices), AMB-11003.3 (limits)
- **What it does:** Keeps a voice start and a press from making two sessions.
- **Rules and edge cases:**
  - 1. A voice start and a press that land together make one session, and the app never makes two.
  - 2. The app never listens for a phrase while a start press is in flight, since listening stops when a session starts.
  - 3. A session started on one device and then on another counts as one session, on the rule in AMB-11000.
  - 4. The app never merges two sessions that started more than a minute apart, since those are two sessions.
  - 5. The record names the scene once for the session and never twice.
  - 6. The app never asks which start the user meant.
  - 7. The app never counts how a session was started and keeps no mark for it.
- **Data:** session.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** session state.
- **Dependencies:** AMB-11000.
- **Acceptance:**
  - [ ] One session from two starts.
  - [ ] Listening stops on a start.
  - [ ] Two devices count once.
  - [ ] Two starts a minute apart are two sessions.
  - [ ] No mark for how it started.
- **Test plan:** unit (voice and press together, two devices, starts a minute apart).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` exposes `listenForSpeech(timeoutMs)` and no session start guards it.
- **Arabic and RTL:** Direction independent.

### AMB-11004 What a double start does not do

- **Parent / sub-features:** child of AMB-11000, children AMB-11004.1 (no queue), AMB-11004.2 (no count), AMB-11004.3 (limits)
- **What it does:** Keeps the app from turning repeated presses into a queue or a habit.
- **Rules and edge cases:**
  - 1. The app holds no queue of sessions and never starts one after another on its own.
  - 2. The app never counts presses on the start control and never shows how many sessions a user started in a row.
  - 3. The app never disables the start control after repeated presses and never asks the user to slow down.
  - 4. The app never treats a double start as an error and never shows a line about it.
  - 5. The app never changes a session's length because the control was pressed twice.
  - 6. No copy warns about pressing twice.
  - 7. The help states in one sentence that one session runs at a time.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-11000.
- **Acceptance:**
  - [ ] No queue.
  - [ ] No press counts.
  - [ ] Control never disabled.
  - [ ] No error line.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no queue path exists.
- **Sources:** our design.
- **Baseline:** `[ ]` no start guard exists.
- **Arabic and RTL:** The sentence is translated.
