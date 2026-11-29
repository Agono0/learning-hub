# 08.113 Ambient focus: a break a user starts

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/worker/src/study-room.ts` and `packages/core/src/focus-soundscape.ts`. The break between sessions is AMB-8800; a long break is AMB-9700.

### AMB-11200 Starting a break without a session

- **Parent / sub-features:** child of AMB-8800, children AMB-11200.1 (the control), AMB-11200.2 (what plays), AMB-11200.3 (limits)
- **What it does:** Lets a user take a break on its own, with no session before it.
- **Rules and edge cases:**
  - 1. The session screen offers a control to start a break, and the app never hides it because no session ran before.
  - 2. A break started this way runs the app's own break length, on the rule in AMB-9700.
  - 3. The scene keeps playing at its own volume through the break, on the rule in AMB-9601.
  - 4. A break started this way records nothing, since a break is not a session.
  - 5. The app never asks whether the user meant to start a session instead.
  - 6. A session started during the break ends it, on the rule in AMB-11002.
  - 7. The app never shows a count of breaks in a day and never puts a break in the week's bars.
- **Data:** break.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** session state.
- **Dependencies:** AMB-8800.
- **Acceptance:**
  - [ ] Control always there.
  - [ ] App's own break length.
  - [ ] Scene keeps playing.
  - [ ] Nothing recorded.
  - [ ] No count of breaks.
- **Test plan:** unit (break without a session), device check of a session started mid break.
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/worker/src/study-room.ts` keeps the break that follows a session and nothing starts one on its own.
- **Arabic and RTL:** Minutes take the Arabic plural form for the number.

### AMB-11201 A break taken while nothing else runs

- **Parent / sub-features:** child of AMB-11200, children AMB-11201.1 (the screen), AMB-11201.2 (the end), AMB-11201.3 (limits)
- **What it does:** Keeps the screen clear about a break that runs on its own.
- **Rules and edge cases:**
  - 1. The screen shows the break's remaining time and the scene's name, and nothing about a session.
  - 2. The break ends with its own short sentence and its chime, on the rules in AMB-9203 and AMB-11100.
  - 3. The app never shows a session's length during a break and never counts the break against one.
  - 4. The app never starts a session when the break ends and never offers a countdown to one.
  - 5. The screen returns to the start control when the break ends, and the app says nothing else.
  - 6. A user who leaves the screen keeps the break running, on the rule in AMB-9701.
  - 7. The app never shows the break's time in the browser's tab, on the rule in DSG-11004.
- **Data:** break.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** session state.
- **Dependencies:** AMB-11200.
- **Acceptance:**
  - [ ] Time and scene only.
  - [ ] Sentence and chime at the end.
  - [ ] No session length shown.
  - [ ] Nothing started at the end.
  - [ ] Break survives leaving the screen.
- **Test plan:** device check of a break on its own, unit (the screen's fields).
- **Sources:** our design.
- **Baseline:** `[ ]` no break state exists.
- **Arabic and RTL:** Direction follows the device.

### AMB-11202 Two breaks in a row

- **Parent / sub-features:** child of AMB-11200, children AMB-11202.1 (the second), AMB-11202.2 (the record), AMB-11202.3 (limits)
- **What it does:** Lets a user take a second break without the app reading it as a session.
- **Rules and edge cases:**
  - 1. A second break starts after the first ends, and the app never merges two breaks into one long one.
  - 2. Two breaks record nothing and appear in no day's total, on the rule in AMB-10100.
  - 3. The app never counts how many breaks a user takes and never shows a figure.
  - 4. The app never asks why a second break was taken.
  - 5. A break taken after a session that ran less than a minute still records nothing.
  - 6. The app never changes the app's own break length because breaks were taken in a row.
  - 7. A second break keeps the scene playing as the first did.
- **Data:** break.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** session state.
- **Dependencies:** AMB-11200.
- **Acceptance:**
  - [ ] Two breaks stay two.
  - [ ] Nothing recorded.
  - [ ] No count.
  - [ ] No question asked.
  - [ ] Break length unchanged.
- **Test plan:** unit (two breaks in a row), check the record and the week view.
- **Sources:** our design.
- **Baseline:** `[ ]` no break state exists.
- **Arabic and RTL:** Direction independent.

### AMB-11203 A break on a phone with the screen off

- **Parent / sub-features:** child of AMB-11200, children AMB-11203.1 (the sound), AMB-11203.2 (the end), AMB-11203.3 (limits)
- **What it does:** Keeps a hand started break running with the phone in a pocket.
- **Rules and edge cases:**
  - 1. A break keeps its scene playing with the screen off, on the rule in AMB-9703.
  - 2. The break's end is worked out from its start and its length, and the app plays the chime where the device allows it.
  - 3. The app never asks the device to stay awake for a break, on the rule in AMB-10401.
  - 4. A break that ended while the phone slept says nothing when the user returns, beyond the screen showing the start control.
  - 5. The app never restarts a break on waking and never extends one.
  - 6. The app never counts a break's length twice when it wakes.
  - 7. The app keeps no record of a device sleeping during a break.
- **Data:** break.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** session state, audio graph.
- **Dependencies:** AMB-11200.
- **Acceptance:**
  - [ ] Scene plays with the screen off.
  - [ ] End worked out from the start.
  - [ ] No wake lock.
  - [ ] Nothing said on return.
  - [ ] Break never extended.
- **Test plan:** device check of a break with the phone in a pocket.
- **Sources:** our design.
- **Baseline:** `[ ]` no break state exists.
- **Arabic and RTL:** Direction independent.

### AMB-11204 What a hand started break does not do

- **Parent / sub-features:** child of AMB-11200, children AMB-11204.1 (no chaining), AMB-11204.2 (no habit), AMB-11204.3 (limits)
- **What it does:** Keeps a break a break, and not the start of a routine the app runs.
- **Rules and edge cases:**
  - 1. A break never chains into a session or into another break, on the rule in AMB-9704.
  - 2. The app never reminds a user to take a break and never starts one on its own.
  - 3. A break never counts toward a habit and never appears in a habit's marks, on the rule in AMB-10103.
  - 4. The app never sets a break length from what a user chose before, on the rule in AMB-9704.
  - 5. No copy calls a break a rest period, a pause or a recess.
  - 6. The app never shows a break's time as a target or a goal.
  - 7. The help states in one sentence that a break can be started on its own and runs from one to thirty minutes.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-11200.
- **Acceptance:**
  - [ ] No chaining.
  - [ ] No reminders.
  - [ ] Not in a habit.
  - [ ] No remembered length.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no chain or habit path exists.
- **Sources:** our design.
- **Baseline:** `[ ]` no break state exists.
- **Arabic and RTL:** The sentence is translated.
