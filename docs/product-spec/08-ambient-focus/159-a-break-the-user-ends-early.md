# 08.159 Ambient focus: a break the user ends early

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A break started by hand is AMB-11300 and break length is AMB-8800. Sessions are recorded through `packages/db/src/repos/focus-extras.ts`.

### AMB-15900 A break the user ends early

- **Parent / sub-features:** child of AMB-11300, children AMB-15900.1 (the break), AMB-15900.2 (the record), AMB-15900.3 (limits)
- **What it does:** Ends a break when the user says so and keeps what actually happened.
- **Rules and edge cases:**
  - 1. A break the user ends early stops at that moment and the app never keeps counting the break's time.
  - 2. The app records the break's real length and the app never records the length it was set to.
  - 3. The app starts the session again when the user asks and the app never starts it on its own.
  - 4. The app never counts an ended break as a full break in the week's totals, on the rule in AMB-13700.
  - 5. The app never asks the user whether they are sure.
  - 6. The app never shows a line about a short break.
  - 7. The app keeps the session's own length for the next session and the app never shortens it, on the rule in AMB-8700.
- **Data:** the break row with its real length.
- **API and events:** PATCH `/api/focus/sessions/:id/break` with `endedAt`.
- **UI:** the break screen; states: break running, break ended.
- **Repo placement:** db repo `packages/db/src/repos/focus-extras.ts`, session runtime (path unknown at 37105ab).
- **Dependencies:** AMB-11300, AMB-8800, AMB-13700.
- **Acceptance:**
  - [ ] Break stops at once.
  - [ ] Real length recorded.
  - [ ] Session starts only when asked.
  - [ ] Totals count the real length.
  - [ ] No question asked.
- **Test plan:** unit (end a break early), manual script (end a break after a few seconds).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/focus-extras.ts` holds session rows at commit 37105ab and no rule covers ending a break early.
- **Arabic and RTL:** Direction independent.

### AMB-15901 A break ended early twice in one session

- **Parent / sub-features:** child of AMB-15900, children AMB-15901.1 (the breaks), AMB-15901.2 (the record), AMB-15901.3 (limits)
- **What it does:** Keeps each short break in a session separate instead of merging them into one.
- **Rules and edge cases:**
  - 1. Two breaks ended early in one session are recorded as two and the app never adds them into one longer break.
  - 2. The app keeps each break's own length and the app never shows an average.
  - 3. The app keeps the session's working time right and the app never counts a break as work, on the rule in AMB-13200.
  - 4. The app never shows a line about how many breaks a session had.
  - 5. The app keeps the session's record whole across its breaks and the app never splits it into one row per part, on the rule in AMB-4200.
  - 6. The app never starts a third break on its own after two were ended early.
  - 7. The app keeps the week's total of breaks by their real lengths, on the rule in AMB-13700.
- **Data:** break rows per session.
- **API and events:** one write per break.
- **UI:** the session screen and the record; states: one break, two breaks.
- **Repo placement:** db repo `packages/db/src/repos/focus-extras.ts`.
- **Dependencies:** AMB-15900, AMB-13200, AMB-4200.
- **Acceptance:**
  - [ ] Two breaks kept apart.
  - [ ] Own lengths kept.
  - [ ] Break time not counted as work.
  - [ ] One session row.
  - [ ] No line shown.
- **Test plan:** unit (two short breaks), manual script (end two breaks early in one session).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers two breaks ended early at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-15902 A break ended early while the phone is asleep

- **Parent / sub-features:** child of AMB-15900, children AMB-15902.1 (the sleep), AMB-15902.2 (the length), AMB-15902.3 (limits)
- **What it does:** Keeps a break's length right when the phone slept through part of it.
- **Rules and edge cases:**
  - 1. A break during which the phone slept is recorded with the time the app can account for and the app never counts the sleep as break time.
  - 2. The app ends the break when the phone wakes if it was ended early before the sleep and the app never keeps it running.
  - 3. The app never shows a line about the phone sleeping.
  - 4. The app keeps the session's working time from being counted during the sleep, on the rule in AMB-5900.
  - 5. The app never restarts a break on its own after a sleep.
  - 6. The app keeps the break's record and the app never marks it as failed.
  - 7. The app never counts a break that ran less than a minute.
- **Data:** the break row with its start and end times.
- **API and events:** none.
- **UI:** the break screen; states: awake, slept through.
- **Repo placement:** db repo `packages/db/src/repos/focus-extras.ts`, session runtime (path unknown).
- **Dependencies:** AMB-15900, AMB-5900, AMB-7600.
- **Acceptance:**
  - [ ] Sleep not counted as break.
  - [ ] Break not left running.
  - [ ] No line shown.
  - [ ] Working time right.
  - [ ] Short break not counted.
- **Test plan:** unit (sleep during a break), manual script (start a break, lock the phone, return).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a break during device sleep at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-15903 A break ended early and then the app closed

- **Parent / sub-features:** child of AMB-15900, children AMB-15903.1 (the close), AMB-15903.2 (the next start), AMB-15903.3 (limits)
- **What it does:** Keeps an ended break ended when the app is closed right after.
- **Rules and edge cases:**
  - 1. A break ended early stays ended when the app is closed and the app never brings it back at the next start.
  - 2. The app keeps the break's record through the close and the app never loses its length.
  - 3. The app never resumes the session as if the break were still running.
  - 4. The app shows the session's state at the next start and the app never shows the break screen first.
  - 5. The app never asks the user whether the break had ended.
  - 6. The app never shows a line about the app closing during a break.
  - 7. The app keeps the habit day marked only for time actually worked, on the rule in AMB-13200.
- **Data:** the break row written before the close.
- **API and events:** none.
- **UI:** the app's next start; states: session resumed, break ended.
- **Repo placement:** db repo `packages/db/src/repos/focus-extras.ts`, app shell (path unknown).
- **Dependencies:** AMB-15900, AMB-13200, AMB-14800.
- **Acceptance:**
  - [ ] Break stays ended.
  - [ ] Length kept.
  - [ ] Session not resumed as a break.
  - [ ] No question asked.
  - [ ] Habit day right.
- **Test plan:** unit (close after a break), manual script (end a break, close the app, reopen).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a close right after a break at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-15904 What ending a break early never does

- **Parent / sub-features:** child of AMB-15900, children AMB-15904.1 (no penalty), AMB-15904.2 (no report), AMB-15904.3 (limits)
- **What it does:** Keeps a short break from costing the user a streak, a total or a message.
- **Rules and edge cases:**
  - 1. Ending a break early never breaks the user's habit streak and the app never marks the day as missed, on the rule in AMB-11900.
  - 2. The app never shortens the session because a break ended early.
  - 3. The app never reports how long breaks last and never counts breaks ended early.
  - 4. The app never tells another person that a break ended early.
  - 5. The app never shows a line telling the user to rest longer.
  - 6. The app never adds the missed break time to the session's work time.
  - 7. The help states in one sentence that a break can be ended at any time.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** AMB-15900, AMB-11900.
- **Acceptance:**
  - [ ] Streak kept.
  - [ ] Session length kept.
  - [ ] Nothing reported.
  - [ ] Nobody told.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (end a break early and read the week's record).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what ending a break early may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
