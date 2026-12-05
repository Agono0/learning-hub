# 08.197 Ambient focus: a session the user pauses

**Status:** reachable - `apps/web/src/lib/audio-graph.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The session's clock lives in `packages/core/src/focus-timer.ts`, the running timer in `apps/web/src/lib/use-global-timer.tsx`, and the record in `packages/db/src/repos/focus-extras.ts`.

### AMB-19700 A session the user pauses

- **Parent / sub-features:** child of AMB-8700, children AMB-19700.1 (the pause), AMB-19700.2 (the screen), AMB-19700.3 (limits)
- **What it does:** Stops a session's clock on the user's own command and keeps the time they had already spent.
- **Rules and edge cases:**
  - 1. A pause stops the session's clock at the moment the user pressed it and the app never counts the paused time as focus.
  - 2. The app keeps the time the user had already spent and never starts the session over on resume.
  - 3. The screen says the session is paused and the app never shows a running count while it is stopped.
  - 4. A pause the user starts lasts until they resume it and the app never resumes on a timer of its own.
  - 5. The app keeps the scene playing at its own volume during a pause unless the user stops it, on the rule in AMB-9600.
  - 6. The app never shows a pause as a break and never counts it as one.
  - 7. A pause on a device that then restarts keeps the paused time and the app never resumes on the restart, on the rule in AMB-7600.
- **Data:** the session's spent time and the moment it was paused.
- **API and events:** none.
- **UI:** the session screen; states: running, paused.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the clock; `apps/web/src/lib/use-global-timer.tsx` for the running timer.
- **Dependencies:** AMB-8700, AMB-9600.
- **Acceptance:**
  - [ ] Clock stops.
  - [ ] Spent time kept.
  - [ ] Screen says paused.
  - [ ] No self resume.
  - [ ] Not counted as a break.
- **Test plan:** unit (clock stop and resume), manual script (pause a session for five minutes and resume).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-timer.ts` holds the session clock at commit 37105ab and no rule covers a pause.
- **Arabic and RTL:** The paused screen keeps the app's own direction and the numbers follow the user's setting.

### AMB-19701 A pause that runs past the session's end

- **Parent / sub-features:** child of AMB-19700, children AMB-19701.1 (the end), AMB-19701.2 (the record), AMB-19701.3 (limits)
- **What it does:** Ends a paused session at the time it would have ended, and never adds the paused time to the session's length.
- **Rules and edge cases:**
  - 1. A session paused past the moment it would have ended is over and the app never resumes it into extra time.
  - 2. The app never counts the paused time toward the session's length and never shortens it either.
  - 3. The session's record says it was paused and the app never records a longer session than the user set.
  - 4. The app never starts a break because the pause ran long.
  - 5. The user can end a paused session by hand and the app keeps the time spent before the pause.
  - 6. A paused session left overnight is over by the next launch and the app never shows it as still paused.
  - 7. The app never reminds the user about a session that is paused and over, on the rule in AMB-16500.
- **Data:** the session's spent time and the pause moment.
- **API and events:** none.
- **UI:** the session screen and the record; states: paused, over.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the clock; db repo `packages/db/src/repos/focus-extras.ts` for the record.
- **Dependencies:** AMB-19700, AMB-15900.
- **Acceptance:**
  - [ ] Ends on time.
  - [ ] Paused time not counted.
  - [ ] Record says paused.
  - [ ] No break started.
  - [ ] Overnight ends.
- **Test plan:** unit (end time from the pause moment), manual script (pause a five minute session and wait ten).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a pause running past the session's end at commit 37105ab; the record is in `packages/db/src/repos/focus-extras.ts`.
- **Arabic and RTL:** Direction independent.

### AMB-19702 A scene that keeps playing during a pause

- **Parent / sub-features:** child of AMB-19700, children AMB-19702.1 (the scene), AMB-19702.2 (the listener), AMB-19702.3 (limits)
- **What it does:** Keeps a scene's layers where they were while a session is paused, and never restarts them when the user resumes.
- **Rules and edge cases:**
  - 1. A pause leaves the scene playing where it is and the app never restarts the layers on resume, on the rule in AMB-19500.
  - 2. The app never changes the scene's volume because the session paused, on the rule in AMB-9600.
  - 3. A user who stops the scene during a pause keeps it stopped on resume and the app never starts it again.
  - 4. The app never counts the paused minutes against the scene's own length.
  - 5. A pause that ends the session leaves the scene playing only if the user's own setting says so, on the rule in AMB-5800.
  - 6. The app never fades the scene out on a pause and never fades it in on a resume.
  - 7. A device that loses the audio route during a pause keeps the scene stopped until the user starts it.
- **Data:** none.
- **API and events:** none.
- **UI:** the session screen; states: scene playing, scene stopped.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the scene's playback; `packages/core/src/focus-timer.ts` for the pause.
- **Dependencies:** AMB-19700, AMB-19500.
- **Acceptance:**
  - [ ] Scene keeps its place.
  - [ ] Volume kept.
  - [ ] Stopped stays stopped.
  - [ ] No fade.
  - [ ] Route loss handled.
- **Test plan:** unit (scene position across a pause), manual script (pause for a minute and listen for a restart).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-graph.ts` holds the scene's playback at commit 37105ab and no rule covers a pause.
- **Arabic and RTL:** Direction independent.

### AMB-19703 A pause the device starts

- **Parent / sub-features:** child of AMB-19700, children AMB-19703.1 (the device), AMB-19703.2 (the user), AMB-19703.3 (limits)
- **What it does:** Keeps a session's own time right when the device stops the app in the background, and never treats that stop as the user's pause.
- **Rules and edge cases:**
  - 1. A session the device stops in the background keeps counting the time the user was focused and the app never counts the gap as paused.
  - 2. The app marks a session the device stopped as interrupted and the app never marks it as paused by the user.
  - 3. A user who comes back sees the session where its clock should be and the app never restarts it at zero.
  - 4. The app never adds the background gap to the session's own length, on the rule in AMB-19701.
  - 5. A device that stops the app for a whole session's length leaves the session over and the app records it as it was, on the rule in AMB-19400.
  - 6. The app never tells the user the device stopped the app unless the session's record is wrong.
  - 7. A call that arrives during a session is not a pause, on the rule in AMB-8200.
- **Data:** the session's spent time and the moment the app stopped.
- **API and events:** none.
- **UI:** the session screen; states: interrupted, resumed.
- **Repo placement:** `apps/web/src/lib/use-global-timer.tsx` for the running timer; `packages/core/src/focus-timer.ts` for the clock.
- **Dependencies:** AMB-19700, AMB-19400.
- **Acceptance:**
  - [ ] Time right.
  - [ ] Marked interrupted.
  - [ ] Not restarted.
  - [ ] No gap counted.
  - [ ] Nothing said unless needed.
- **Test plan:** unit (interrupted session time), manual script (background the app for ten minutes and return).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/use-global-timer.tsx` holds the running timer at commit 37105ab and no rule covers a device that stops the app.
- **Arabic and RTL:** Direction independent.

### AMB-19704 The record of a paused session

- **Parent / sub-features:** child of AMB-19700, children AMB-19704.1 (the record), AMB-19704.2 (the user), AMB-19704.3 (limits)
- **What it does:** Writes a session's record with the time the user actually focused, and keeps the pause visible in it without inflating the numbers.
- **Rules and edge cases:**
  - 1. The record holds the time the user focused and the app never adds the paused time to it.
  - 2. The record says the session was paused once and the app never counts each pause as a separate session.
  - 3. The record's totals for a day add the focused minutes only and the app never adds paused minutes to a total.
  - 4. A session paused and resumed twice still writes one record.
  - 5. The app never shows the paused minutes to anyone but the user.
  - 6. A record exported to a file carries the focused time and the app never carries the pause moments, on the rule in AMB-8600.
  - 7. A habit's own day counts the session's focused time and the app never marks the habit missed because of a pause.
- **Data:** the session's focused time and its pause count.
- **API and events:** none.
- **UI:** the record view; states: one record, totals.
- **Repo placement:** db repo `packages/db/src/repos/focus-extras.ts` for the record.
- **Dependencies:** AMB-19700, AMB-19701.
- **Acceptance:**
  - [ ] Focused time only.
  - [ ] One record.
  - [ ] Totals right.
  - [ ] Export right.
  - [ ] Habit not missed.
- **Test plan:** unit (record totals with a pause), manual script (pause a session twice and read the day's totals).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/focus-extras.ts` holds the session record at commit 37105ab and no rule covers paused time in a total.
- **Arabic and RTL:** The record's numbers follow the user's own setting.
