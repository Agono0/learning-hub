# 08.105 Ambient focus: a session that runs very long

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/worker/src/study-room.ts` and `packages/core/src/focus-lock/battery.ts`. The session itself is AMB-2000; a break that runs long is AMB-9700.

### AMB-10400 A session of three hours

- **Parent / sub-features:** child of AMB-2000, children AMB-10400.1 (the far end), AMB-10400.2 (the app), AMB-10400.3 (limits)
- **What it does:** Lets a session run to three hours without the app pushing the user to stop.
- **Rules and edge cases:**
  - 1. A session may run from five minutes to three hours, and the app refuses a longer choice at the control rather than after the session starts.
  - 2. A long session keeps its scene playing and its time counting, and the app never shortens it on its own.
  - 3. The app never warns that a session is long and never suggests a break.
  - 4. A long session ends with the same chime and sentence as any session, on the rule in AMB-9200.
  - 5. The app never splits a long session into parts in the record, and one session is one line.
  - 6. A session that runs past its length while the app slept still ends once, on the rule in AMB-9701.
  - 7. The app never counts a long session as several and never marks it as unusual.
- **Data:** session.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** session state, worker.
- **Dependencies:** AMB-2000.
- **Acceptance:**
  - [ ] Five minutes to three hours.
  - [ ] Nothing shortened.
  - [ ] No break suggestion.
  - [ ] One line in the record.
  - [ ] No unusual mark.
- **Test plan:** unit (lengths at both ends), device check of a session that runs past its end while asleep.
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/worker/src/study-room.ts` keeps a session's length and applies no upper bound; no length limit is stated anywhere.
- **Arabic and RTL:** Hours and minutes take the Arabic plural forms.

### AMB-10401 A very long session and the battery

- **Parent / sub-features:** child of AMB-10400, children AMB-10401.1 (the sound), AMB-10401.2 (the screen), AMB-10401.3 (limits)
- **What it does:** Keeps a long session from draining a phone because the app held the screen awake.
- **Rules and edge cases:**
  - 1. The app never asks the device to keep the screen awake for a session, at any length.
  - 2. The screen may sleep during a session, and the sound and the clock carry on, on the rule in AMB-9703.
  - 3. Where the device stops the sound on locking, the app does not restart it and does not end the session.
  - 4. The app never warns a user about battery during a session and never ends one for a low battery.
  - 5. The app never keeps a second copy of a scene's sound in memory to save a reload, and the sound is drawn once.
  - 6. A long session keeps the same memory as a short one, since nothing is added to the screen as time passes.
  - 7. The app keeps no record of a device's battery during a session.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** audio graph, session state.
- **Dependencies:** AMB-10400.
- **Acceptance:**
  - [ ] No wake lock.
  - [ ] Session survives the screen sleeping.
  - [ ] No battery warning.
  - [ ] No extra sound copy.
  - [ ] Nothing recorded about the battery.
- **Test plan:** device check of a long session with the screen locked, check memory across an hour.
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-lock/battery.ts` reads a device's battery for the focus lock and no session uses it.
- **Arabic and RTL:** Direction independent.

### AMB-10402 A long session stopped halfway

- **Parent / sub-features:** child of AMB-10400, children AMB-10402.1 (the record), AMB-10402.2 (the note), AMB-10402.3 (limits)
- **What it does:** Records a long session that the user stopped, with the time it ran.
- **Rules and edge cases:**
  - 1. A long session stopped after an hour is recorded with the hour it ran, not with the three it asked for.
  - 2. The record's line shows the time it ran and the scene it played, as any session's line does.
  - 3. The app never marks a stopped session as unfinished and never shows what was left.
  - 4. A note on a stopped session is kept, on the rule in AMB-9502.
  - 5. The app never offers to resume a stopped session and never keeps its remaining time.
  - 6. A stopped session counts toward the day's total for the time it ran, and the app never rounds it to the nearest hour.
  - 7. The app never asks why a session was stopped.
- **Data:** session.
- **API and events:** none.
- **UI:** the record view.
- **Repo placement:** session record.
- **Dependencies:** AMB-10400.
- **Acceptance:**
  - [ ] Time run recorded.
  - [ ] No unfinished mark.
  - [ ] Note kept.
  - [ ] No resume.
  - [ ] No rounding.
- **Test plan:** unit (stopped session's total), check the record's line.
- **Sources:** our design.
- **Baseline:** `[ ]` no upper bound on a session exists, so no stopped long session has been recorded.
- **Arabic and RTL:** The line follows the device's language.

### AMB-10403 Two long sessions in a day

- **Parent / sub-features:** child of AMB-10400, children AMB-10403.1 (the total), AMB-10403.2 (the record), AMB-10403.3 (limits)
- **What it does:** Adds two long sessions without capping a day's total.
- **Rules and edge cases:**
  - 1. A day's total adds its sessions, whatever their length, and the app never caps a day's total.
  - 2. The day's line shows each session in its place and the total at the end, in words.
  - 3. The app never merges two sessions that sit next to each other and never fills the gap between them.
  - 4. A break between two long sessions is not counted in the total, on the rule in AMB-10100.
  - 5. The app never marks a day with more than a set number of hours as unusual.
  - 6. A day whose sessions ran past midnight keeps each session on the day it started, on the rule in AMB-9702.
  - 7. The app never warns about a long day and never suggests stopping.
- **Data:** sessions.
- **API and events:** none.
- **UI:** the record view.
- **Repo placement:** session record.
- **Dependencies:** AMB-10400.
- **Acceptance:**
  - [ ] Total adds every session.
  - [ ] Each session in its place.
  - [ ] No merging.
  - [ ] Breaks not counted.
  - [ ] No unusual mark.
- **Test plan:** unit (day total across two long sessions and a break), check the day's line.
- **Sources:** our design.
- **Baseline:** `[ ]` no day total is capped and no long session has been recorded.
- **Arabic and RTL:** Numbers follow the device's digits.

### AMB-10404 What a long session does not become

- **Parent / sub-features:** child of AMB-10400, children AMB-10404.1 (no goal), AMB-10404.2 (no chain), AMB-10404.3 (limits)
- **What it does:** Keeps a long session from becoming a target the app sets or a chain it runs.
- **Rules and edge cases:**
  - 1. The app never sets a daily or weekly time target and never shows progress toward one.
  - 2. A long session never chains into another session or into a break on its own, on the rule in AMB-9704.
  - 3. The app never suggests a longer session after a long one and never offers a next length.
  - 4. No copy calls a long session deep work, a sprint or a block.
  - 5. The app never compares a user's long sessions with anyone else's and keeps no such figures.
  - 6. The app never extends a session past its length and never offers to.
  - 7. The help states in one sentence that a session runs from five minutes to three hours and ends by itself.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-10400.
- **Acceptance:**
  - [ ] No target.
  - [ ] No chain.
  - [ ] No suggested length.
  - [ ] No comparison.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no target or chain path exists.
- **Sources:** our design.
- **Baseline:** `[ ]` no target exists and no session length is stated.
- **Arabic and RTL:** The sentence is translated.
