# 08.148 Ambient focus: a session when the phone is shut down

**Status:** reachable - `apps/web/src/lib/use-global-timer.tsx` exists and the import graph reaches it; `packages/core/tests/habits.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The session clock runs through `apps/web/src/lib/use-global-timer.tsx` and the record is AMB-9100. A session ended while the user is away is AMB-13602.

### AMB-14800 A phone shut down during a session

- **Parent / sub-features:** child of AMB-9100, children AMB-14800.1 (the record), AMB-14800.2 (the sound), AMB-14800.3 (limits)
- **What it does:** Keeps what a session counted when the user shuts the phone down in the middle of it.
- **Rules and edge cases:**
  - 1. A phone shut down during a session ends the session at the last minute the app saw and the app never counts the time the phone was off.
  - 2. The app keeps the minutes the session ran and never throws the session away.
  - 3. The app never shows a line about the phone being shut down.
  - 4. The app never starts a new session on the next open and never resumes the old one.
  - 5. The record keeps the scene the session used and the app never writes a blank scene.
  - 6. The app never counts the shut down as a break, on the rule in AMB-12400.
  - 7. A session shut down before its first minute is dropped and the app never writes a zero minute session.
- **Data:** sessions.ended_at set to the last minute the app saw; sessions.ended_by `shutdown`.
- **API and events:** emits `focus.session.ended` on the next open.
- **UI:** the record; states: session kept, session dropped.
- **Repo placement:** core focus module (new), web lib `apps/web/src/lib/use-global-timer.tsx`, db repo for sessions (path unknown at 37105ab).
- **Dependencies:** AMB-9100, AMB-13602, AMB-12400.
- **Acceptance:**
  - [ ] Minutes kept.
  - [ ] No time while off counted.
  - [ ] No line shown.
  - [ ] No resume.
  - [ ] Scene kept.
- **Test plan:** unit (session ended by a shutdown), manual script (run a session, shut the phone down, open the app).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/use-global-timer.tsx` runs the session clock at commit 37105ab and carries no rule for a phone shut down.
- **Arabic and RTL:** Direction independent.

### AMB-14801 A session that was running when the phone came back on

- **Parent / sub-features:** child of AMB-14800, children AMB-14801.1 (the screen), AMB-14801.2 (the scene), AMB-14801.3 (limits)
- **What it does:** Opens on the screen a user expects after a restart, without a resumed timer they did not ask for.
- **Rules and edge cases:**
  - 1. The app after a restart opens on the screen before a session and the app never opens on a running timer.
  - 2. The app never plays a scene on its own after a restart.
  - 3. The app shows the last scene ready to start and the app never starts it.
  - 4. The app never shows a line about a session that was running before the restart.
  - 5. The app never asks the user to continue the old session.
  - 6. A user who starts a session after a restart gets a new session and the app never merges it with the old one.
  - 7. The app never counts the restart as time in the new session.
- **Data:** none.
- **API and events:** none.
- **UI:** the screen before a session; states: after a restart, scene ready.
- **Repo placement:** core focus module, web component `apps/web/src/components/SoundscapeBar.tsx`.
- **Dependencies:** AMB-14800, AMB-14201.
- **Acceptance:**
  - [ ] No running timer.
  - [ ] No scene played.
  - [ ] Last scene ready.
  - [ ] No continue asked.
  - [ ] New session separate.
- **Test plan:** manual script (restart with a session running), UI (start screen after a restart).
- **Sources:** our design.
- **Baseline:** `[ ]` no restart rule exists for a session at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-14802 A habit marked while the phone was on

- **Parent / sub-features:** child of AMB-14800, children AMB-14802.1 (the mark), AMB-14802.2 (the words), AMB-14802.3 (limits)
- **What it does:** Keeps a habit mark made before a shutdown when the app opens again.
- **Rules and edge cases:**
  - 1. A habit marked before a shutdown stays marked after the restart and the app never asks the user to mark it again.
  - 2. The mark keeps the day it was made and the app never moves it to the day of the restart.
  - 3. A mark the app had not yet sent is sent after the restart and the app never drops it.
  - 4. The app never marks a habit on its own after a restart.
  - 5. The app never shows a line about a mark from before the restart.
  - 6. A habit's own count after a restart follows the rule in `packages/core/src/habits.ts`.
  - 7. The app never treats the restart as a new day for a habit.
- **Data:** habit marks table, one row per habit and day.
- **API and events:** PATCH `/api/habits/:id/mark` sent after the restart.
- **UI:** the today screen; states: mark kept, mark sent late.
- **Repo placement:** core habits module `packages/core/src/habits.ts`, db repo `packages/db/src/repos/habits.ts`.
- **Dependencies:** AMB-14800, AMB-11300.
- **Acceptance:**
  - [ ] Mark kept.
  - [ ] Day kept.
  - [ ] Late mark sent.
  - [ ] No line shown.
  - [ ] Count per the habit rule.
- **Test plan:** unit (mark across a restart), manual script (mark a habit, restart, open the app).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/habits.ts` counts habit days at commit 37105ab and carries no rule for a restart.
- **Arabic and RTL:** The day follows the device's own calendar and its numerals follow the numbers research file.

### AMB-14803 A phone shut down while the app was writing

- **Parent / sub-features:** child of AMB-14800, children AMB-14803.1 (the write), AMB-14803.2 (the record), AMB-14803.3 (limits)
- **What it does:** Keeps a half written session from reading as a session with no end.
- **Rules and edge cases:**
  - 1. A write cut off by a shutdown leaves either the whole session or nothing and the app never keeps a half row.
  - 2. The app on the next open writes the session again from what it holds and the app never writes it twice.
  - 3. The app never shows a session with no end in the record.
  - 4. The app never shows a line about a write cut off.
  - 5. The app never asks the user to check the record.
  - 6. A session lost this way is not counted in a week's total, on the rule in AMB-13700.
  - 7. The app never repairs a record by inventing an end time.
- **Data:** the session row written whole or not at all.
- **API and events:** none.
- **UI:** the record; states: whole row, nothing written.
- **Repo placement:** core focus module, db repo for sessions (path unknown).
- **Dependencies:** AMB-14800, AMB-13700.
- **Acceptance:**
  - [ ] No half row.
  - [ ] Written once.
  - [ ] No session without an end.
  - [ ] Nothing asked of the user.
  - [ ] No invented end time.
- **Test plan:** unit (write cut off), manual script (shut the phone down during a save).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for a cut off write exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-14804 What a shutdown never costs

- **Parent / sub-features:** child of AMB-14800, children AMB-14804.1 (no loss), AMB-14804.2 (no report), AMB-14804.3 (limits)
- **What it does:** Keeps a shutdown from costing the user their record, their scenes or their habits.
- **Rules and edge cases:**
  - 1. A shutdown never clears a user's record and the app never starts a fresh record after one.
  - 2. The app never loses a scene the user hid, on the rule in AMB-14100.
  - 3. The app never loses the length the user chose, on the rule in AMB-14600.
  - 4. The app never reports a shutdown and never counts how many a user had.
  - 5. The app never shows a message about a shutdown on the next open.
  - 6. The app never keeps a running session after the phone is shut down and the app never pretends one is running.
  - 7. The help states in one sentence that a session ends at the last minute the app saw.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** AMB-14800, AMB-14100, AMB-14600.
- **Acceptance:**
  - [ ] Record kept.
  - [ ] Hidden scenes kept.
  - [ ] Length kept.
  - [ ] Nothing reported.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (shut the phone down and open the app).
- **Sources:** our design.
- **Baseline:** `[ ]` no shutdown rule exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
