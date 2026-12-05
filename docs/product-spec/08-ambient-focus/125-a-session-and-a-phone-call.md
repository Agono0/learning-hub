# 08.125 Ambient focus: a session and a phone call

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The app's sound runs through `apps/web/src/lib/audio-engine.ts`. A session's time is AMB-11700, its scene is AMB-9600 and its chime is AMB-11100.

### AMB-12500 A call that starts during a session

- **Parent / sub-features:** child of AMB-5000, children AMB-12500.1 (the session), AMB-12500.2 (the sound), AMB-12500.3 (limits)
- **What it does:** Keeps a session running when a call takes the phone's sound, without counting the call as a break.
- **Rules and edge cases:**
  - 1. A session keeps running when a call starts and the app never ends it for the call.
  - 2. The session's time keeps counting through the call, on the rule in AMB-11700.
  - 3. The app never shows a line about the call and never names the caller.
  - 4. The app never restarts the scene when the call ends and never plays it over the call.
  - 5. A session that ends during a call plays no chime and the app never queues one, on the rule in AMB-12001.
  - 6. The app never asks the user to end the session before taking a call.
  - 7. The app never counts calls taken during a session.
- **Data:** sessions.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** soundscape.
- **Dependencies:** AMB-5000.
- **Acceptance:**
  - [ ] Session keeps running.
  - [ ] Time keeps counting.
  - [ ] No line about the call.
  - [ ] No chime queued.
  - [ ] Nothing asked.
- **Test plan:** device check with a call during a session.
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` drives the app's sound at commit 37105ab and carries no rule for a call taking the output.
- **Arabic and RTL:** Direction independent.

### AMB-12501 A call that takes the sound mid scene

- **Parent / sub-features:** child of AMB-12500, children AMB-12501.1 (the scene), AMB-12501.2 (the return), AMB-12501.3 (limits)
- **What it does:** Keeps a scene's own state while the phone gives its sound to a call.
- **Rules and edge cases:**
  - 1. A scene stops when the sound is taken and the app never keeps playing under a call.
  - 2. The scene comes back at the same volume after the call, on the rule in AMB-9600.
  - 3. The app never changes the scene's own name or its record, on the rule in AMB-12002.
  - 4. The app never shows a paused state on the session screen.
  - 5. The app never asks whether to resume the sound.
  - 6. A user who changes the scene during a call hears the new one after it ends.
  - 7. The app never keeps a second copy of the scene for the call.
- **Data:** sessions, scenes.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** soundscape.
- **Dependencies:** AMB-12500.
- **Acceptance:**
  - [ ] Scene stops for the call.
  - [ ] Same volume after.
  - [ ] No paused state.
  - [ ] Nothing asked.
  - [ ] New scene heard.
- **Test plan:** device check of the sound before and after a call.
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a scene while the sound is taken at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-12502 A session started during a call

- **Parent / sub-features:** child of AMB-12500, children AMB-12502.1 (the start), AMB-12502.2 (the words), AMB-12502.3 (limits)
- **What it does:** Starts a session even when the phone's sound belongs to a call, without a warning.
- **Rules and edge cases:**
  - 1. A session starts during a call and keeps its own time, on the rule in AMB-11700.
  - 2. The app never blocks the start and never asks the user to wait.
  - 3. The app never shows a line about the call on the session screen.
  - 4. The session's scene plays after the call ends and the app never starts it over the call.
  - 5. The app never records that the session began during a call.
  - 6. The app never switches to the silent scene for the user, on the rule in AMB-11802.
  - 7. The app never asks for a permission to play sound during a call.
- **Data:** sessions.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** soundscape.
- **Dependencies:** AMB-12500.
- **Acceptance:**
  - [ ] Session starts.
  - [ ] Time counts.
  - [ ] No line about the call.
  - [ ] Scene plays after.
  - [ ] Nothing recorded.
- **Test plan:** device check of a start during a call.
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a start during a call at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-12503 A break during a call

- **Parent / sub-features:** child of AMB-12500, children AMB-12503.1 (the break), AMB-12503.2 (its end), AMB-12503.3 (limits)
- **What it does:** Keeps a break's own time through a call, on the same rule as a session.
- **Rules and edge cases:**
  - 1. A break keeps running through a call and the app never ends it early.
  - 2. A break that ran past its end during a call shows its end time when the screen returns, on the rule in AMB-11502.
  - 3. The app never turns a break into a session because of a call.
  - 4. A break started by hand follows the rule in AMB-11200 and counts the same way.
  - 5. The app never shows a line about the call on a break's screen.
  - 6. The app never plays a break's scene over a call.
  - 7. The app never asks the user to end a break before a call.
- **Data:** sessions.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** timer.
- **Dependencies:** AMB-12500.
- **Acceptance:**
  - [ ] Break keeps running.
  - [ ] End time from the clock.
  - [ ] Never becomes a session.
  - [ ] No line about the call.
  - [ ] Nothing asked.
- **Test plan:** device check of a break across a call.
- **Sources:** our design.
- **Baseline:** `[ ]` no break rule covers a call at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-12504 What a call never changes

- **Parent / sub-features:** child of AMB-12500, children AMB-12504.1 (no data), AMB-12504.2 (no report), AMB-12504.3 (limits)
- **What it does:** Keeps a call out of the app's records and out of its permissions.
- **Rules and edge cases:**
  - 1. The app never reads a call's number, its length or who called.
  - 2. The app never asks for a permission to see calls.
  - 3. The app never records a call in a session's own line.
  - 4. The app never counts calls during sessions and never reports one.
  - 5. The app never changes a session's length because of a call.
  - 6. The app never sends anything about a call anywhere.
  - 7. The help states in one sentence that a session keeps its own time while a call runs.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-12500.
- **Acceptance:**
  - [ ] No call data read.
  - [ ] No permission asked.
  - [ ] Nothing recorded.
  - [ ] No counts.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check the permission list.
- **Sources:** our design.
- **Baseline:** `[ ]` no call permission is asked at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
