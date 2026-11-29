# 08.138 Ambient focus: a session paused and picked up

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The session clock runs through `apps/web/src/lib/use-global-timer.tsx` and the record is AMB-9100. A long break is AMB-12400 and the scene at the end of a session is AMB-12100.

### AMB-13800 A session the user pauses

- **Parent / sub-features:** child of AMB-9100, children AMB-13800.1 (the pause), AMB-13800.2 (the record), AMB-13800.3 (limits)
- **What it does:** Stops a session's clock when the user steps away and keeps the paused minutes out of the record.
- **Rules and edge cases:**
  - 1. A pause stops the clock and the app never counts the paused minutes in the session.
  - 2. The app keeps the scene playing or stops it as the user chose when they paused, on the rule in AMB-12002.
  - 3. The app never ends a session because the user paused it.
  - 4. A pause while the screen is off works the same way and the app never needs the screen on.
  - 5. The app never pauses a session on its own and never pauses after a stretch of no touch.
  - 6. A session paused for longer than the app's own limit of two hours, proposal, ends there and the app never keeps counting the wait.
  - 7. The app never shows a line about a pause.
- **Data:** sessions.paused_at, sessions.paused_minutes; migration 040.
- **API and events:** none.
- **UI:** the session screen; states: running, paused, paused too long.
- **Repo placement:** core focus module (new), web lib `apps/web/src/lib/use-global-timer.tsx`, db repo for sessions (path unknown at 37105ab).
- **Dependencies:** AMB-9100, AMB-12002, AMB-12400.
- **Acceptance:**
  - [ ] Clock stops.
  - [ ] Paused minutes left out.
  - [ ] Session not ended by a pause.
  - [ ] Works with the screen off.
  - [ ] Ends after two hours paused.
- **Test plan:** unit (paused minutes), manual script (pause a session for five minutes, resume).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/use-global-timer.tsx` runs the session clock at commit 37105ab and carries no pause.
- **Arabic and RTL:** Direction independent.

### AMB-13801 A paused session picked up again

- **Parent / sub-features:** child of AMB-13800, children AMB-13801.1 (the resume), AMB-13801.2 (the sound), AMB-13801.3 (limits)
- **What it does:** Puts a paused session back to running with the same scene and the minutes it had.
- **Rules and edge cases:**
  - 1. A paused session picked up again counts from where it stopped and the app never starts the minutes from zero.
  - 2. The scene starts again from the beginning and the app never tries to pick it up part way.
  - 3. The app never asks the user to choose a scene again.
  - 4. A resume after the app was closed keeps the session and the minutes it had.
  - 5. The app never resumes a session that ended at the paused limit and never asks the user to start again.
  - 6. A resume while another session is running is refused and the app offers the running one.
  - 7. The app never shows a line after a resume.
- **Data:** sessions.paused_at cleared on a resume; minutes kept.
- **API and events:** none.
- **UI:** the session screen; states: resumed, ended at the limit, another session running.
- **Repo placement:** core focus module, web lib `apps/web/src/lib/use-global-timer.tsx`.
- **Dependencies:** AMB-13800.
- **Acceptance:**
  - [ ] Minutes continue.
  - [ ] Scene starts from the beginning.
  - [ ] No scene asked for.
  - [ ] Resume after a restart keeps the minutes.
  - [ ] Ended session not resumed.
- **Test plan:** unit (resume after a pause), manual script (pause, close the app, resume).
- **Sources:** our design.
- **Baseline:** `[ ]` no pause exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-13802 A session paused with the sound still playing

- **Parent / sub-features:** child of AMB-13800, children AMB-13802.1 (the sound), AMB-13802.2 (the record), AMB-13802.3 (limits)
- **What it does:** Lets the user keep the scene going through a pause so a quiet stretch does not cut the sound.
- **Rules and edge cases:**
  - 1. A pause that keeps the sound playing keeps the scene going and the app never restarts it on a resume.
  - 2. The record counts no minutes for a paused stretch even while the sound plays, on the rule in AMB-13800.
  - 3. The app never treats the paused stretch as a session and never adds it to a week's total, on the rule in AMB-13700.
  - 4. A user who stops the sound during a pause hears nothing on a resume until they start the scene again.
  - 5. The app never asks the user whether to keep the sound and takes the choice they made when they set up the session.
  - 6. A pause with the sound playing while the phone is in a call keeps the scene going, on the rule in AMB-12300.
  - 7. The app never shows a line about the sound during a pause.
- **Data:** sessions.pause_kept_sound (boolean); migration 040.
- **API and events:** none.
- **UI:** the session screen; states: paused with sound, paused silent.
- **Repo placement:** core focus module, web lib `apps/web/src/lib/audio-engine.ts`.
- **Dependencies:** AMB-13800, AMB-13700, AMB-12300.
- **Acceptance:**
  - [ ] Sound keeps through the pause.
  - [ ] No minutes counted.
  - [ ] Not in the week's total.
  - [ ] Stopped sound stays stopped.
  - [ ] No question asked.
- **Test plan:** unit (paused minutes with sound), device check (pause during a call).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` plays a scene at commit 37105ab and carries no rule for a pause.
- **Arabic and RTL:** Direction independent.

### AMB-13803 A session paused so long that it ends

- **Parent / sub-features:** child of AMB-13800, children AMB-13803.1 (the end), AMB-13803.2 (the words), AMB-13803.3 (limits)
- **What it does:** Ends a session the user left paused and keeps what it counted, without a message when they come back.
- **Rules and edge cases:**
  - 1. A session paused for more than the app's own limit of two hours, proposal, ends at the limit and the app never keeps it waiting.
  - 2. The record keeps the minutes the session ran before the pause and the app never throws them away.
  - 3. The app never shows a line when the user comes back to an ended session.
  - 4. The app never offers to resume the session and the app never starts a new one for the user.
  - 5. A session ended at the limit keeps its scene in the record and the app never swaps in the app's own scene.
  - 6. The app never counts the paused stretch as a break, on the rule in AMB-12400.
  - 7. The app never keeps a paused session after the device restarts.
- **Data:** sessions.ended_at set to the limit; sessions.ended_by `pause_limit`.
- **API and events:** emits `focus.session.ended`.
- **UI:** the session screen on the next open; states: ended, record shown.
- **Repo placement:** core focus module, web lib `apps/web/src/lib/use-global-timer.tsx`.
- **Dependencies:** AMB-13800, AMB-12400.
- **Acceptance:**
  - [ ] Ends at the limit.
  - [ ] Minutes before the pause kept.
  - [ ] No line shown.
  - [ ] No resume offered.
  - [ ] Scene kept in the record.
- **Test plan:** unit (pause past the limit), manual script (pause a session, open the app the next day).
- **Sources:** our design.
- **Baseline:** `[ ]` no pause limit exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-13804 What a pause never does

- **Parent / sub-features:** child of AMB-13800, children AMB-13804.1 (no nag), AMB-13804.2 (no report), AMB-13804.3 (limits)
- **What it does:** Keeps a pause from turning into a message, a count or a judgement about the user's attention.
- **Rules and edge cases:**
  - 1. The app never shows a message about a pause and never asks why the user paused.
  - 2. The app never counts pauses and never shows how many a session had.
  - 3. The app never reports a pause to a service and never sends it to the model features.
  - 4. The app never shortens a future session because of a pause.
  - 5. The app never tells another person that the user paused.
  - 6. The app never shows a badge for a session with no pauses.
  - 7. The help states in one sentence that a paused stretch is not counted in a session.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** AMB-13800.
- **Acceptance:**
  - [ ] No message.
  - [ ] Pauses not counted.
  - [ ] Nothing reported.
  - [ ] No badge.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no model call takes pause data, manual script (pause three times in one session).
- **Sources:** our design.
- **Baseline:** `[ ]` no pause exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
